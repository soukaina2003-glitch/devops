package com.ecommerce.service;

import com.ecommerce.dto.OrderDTO;
import com.ecommerce.dto.OrderItemDTO;
import com.ecommerce.dto.OrderItemRequest;
import com.ecommerce.dto.OrderRequest;
import com.ecommerce.dto.OrderStatusHistoryDTO;
import com.ecommerce.entity.*;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.UserRepository;
import com.ecommerce.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderService {

    private static final Logger logger = LoggerFactory.getLogger(OrderService.class);

    private static final Map<Order.OrderStatus, Set<Order.OrderStatus>> ALLOWED_TRANSITIONS = Map.of(
            Order.OrderStatus.PENDING, EnumSet.of(Order.OrderStatus.CONFIRMED, Order.OrderStatus.PROCESSING, Order.OrderStatus.CANCELLED),
            Order.OrderStatus.CONFIRMED, EnumSet.of(Order.OrderStatus.PROCESSING, Order.OrderStatus.SHIPPED, Order.OrderStatus.CANCELLED),
            Order.OrderStatus.PROCESSING, EnumSet.of(Order.OrderStatus.SHIPPED, Order.OrderStatus.CANCELLED),
            Order.OrderStatus.SHIPPED, EnumSet.of(Order.OrderStatus.DELIVERED),
            Order.OrderStatus.DELIVERED, EnumSet.noneOf(Order.OrderStatus.class),
            Order.OrderStatus.CANCELLED, EnumSet.noneOf(Order.OrderStatus.class)
    );

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;
    private final PaymentService paymentService;
    private final NotificationService notificationService;
    private final SettingsService settingsService;

    @Transactional
    public OrderDTO placeOrder(OrderRequest orderRequest) {
        logger.info("Placing new order");

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userDetails.getId()));

        Order order = new Order();
        order.setUser(user);
        order.setStatus(Order.OrderStatus.PENDING);
        order.setShippingName(orderRequest.getShippingName() != null ? orderRequest.getShippingName() : user.getFullName());
        order.setShippingPhone(orderRequest.getShippingPhone() != null ? orderRequest.getShippingPhone() : user.getPhone());
        order.setShippingAddress(orderRequest.getShippingAddress() != null ? orderRequest.getShippingAddress() : user.getAddress());
        order.setShippingCity(orderRequest.getShippingCity() != null ? orderRequest.getShippingCity() : user.getCity());
        order.setShippingPostalCode(orderRequest.getShippingPostalCode() != null ? orderRequest.getShippingPostalCode() : user.getPostalCode());
        order.setNotes(orderRequest.getNotes());

        BigDecimal itemsSubtotal = BigDecimal.ZERO;
        for (OrderItemRequest itemRequest : orderRequest.getItems()) {
            Product product = productRepository.findById(itemRequest.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", itemRequest.getProductId()));

            inventoryService.validateStock(product.getId(), itemRequest.getQuantity());

            OrderItem orderItem = new OrderItem();
            orderItem.setProduct(product);
            orderItem.setQuantity(itemRequest.getQuantity());
            orderItem.setPrice(product.getPrice());
            order.addOrderItem(orderItem);

            itemsSubtotal = itemsSubtotal.add(product.getPrice().multiply(BigDecimal.valueOf(itemRequest.getQuantity())));
        }

        StoreSettings settings = settingsService.getOrCreateEntity();
        BigDecimal shippingFee = settings.getShippingFee() != null ? settings.getShippingFee() : BigDecimal.ZERO;
        BigDecimal freeThreshold = settings.getFreeShippingThreshold() != null ? settings.getFreeShippingThreshold() : BigDecimal.ZERO;
        if (freeThreshold.compareTo(BigDecimal.ZERO) > 0 && itemsSubtotal.compareTo(freeThreshold) >= 0) {
            shippingFee = BigDecimal.ZERO;
        }
        order.setShippingCost(shippingFee);
        order.calculateTotal();

        Order savedOrder = orderRepository.save(order);

        Payment payment = paymentService.processPayment(savedOrder, orderRequest.getPaymentMethod());
        savedOrder.setPayment(payment);

        for (OrderItem item : savedOrder.getOrderItems()) {
            inventoryService.deductStock(item.getProduct().getId(), item.getQuantity(),
                    "Order #" + savedOrder.getId());
        }

        addTimelineEntry(savedOrder, Order.OrderStatus.PENDING, "Commande créée (" + payment.getPaymentMethod() + ")", user.getUsername());
        orderRepository.save(savedOrder);

        notificationService.createNotification(
                Notification.NotificationType.NEW_ORDER,
                "Nouvelle commande #" + savedOrder.getId(),
                "Commande de " + user.getUsername() + " d'un montant de " + savedOrder.getTotalAmount() + " MAD.",
                savedOrder.getId(),
                "ORDER");

        logger.info("Order placed successfully with id: {}", savedOrder.getId());
        return mapToDTO(savedOrder);
    }

    public List<OrderDTO> getUserOrderHistory() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        return getOrdersByUserId(userDetails.getId());
    }

    public List<OrderDTO> getOrdersByUserId(Long userId) {
        List<Order> orders = orderRepository.findUserOrderHistory(userId);
        return orders.stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public OrderDTO getOrderById(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(auth -> auth.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !order.getUser().getId().equals(userDetails.getId())) {
            throw new AccessDeniedException("You don't have permission to view this order");
        }

        return mapToDTO(order);
    }

    public Page<OrderDTO> getAllOrders(Pageable pageable) {
        return orderRepository.findAll(pageable)
                .map(this::mapToDTO);
    }

    public Page<OrderDTO> getAllOrdersFiltered(String status, String search, LocalDateTime startDate,
            LocalDateTime endDate, Pageable pageable) {
        Order.OrderStatus orderStatus = null;
        if (status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL")) {
            orderStatus = Order.OrderStatus.valueOf(status.toUpperCase());
        }
        String normalizedSearch = search == null || search.isBlank() ? null : search.trim();
        return orderRepository.findByAdminFilters(orderStatus, normalizedSearch, startDate, endDate, pageable)
                .map(this::mapToDTO);
    }

    @Transactional
    public OrderDTO updateOrderStatus(Long orderId, String targetStatusStr, String note) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        Order.OrderStatus targetStatus = Order.OrderStatus.valueOf(targetStatusStr.trim().toUpperCase());
        Order.OrderStatus currentStatus = order.getStatus();

        if (currentStatus == targetStatus) {
            return mapToDTO(order);
        }

        Set<Order.OrderStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(currentStatus, EnumSet.noneOf(Order.OrderStatus.class));
        if (!allowed.contains(targetStatus)) {
            throw new IllegalStateException(
                    "Invalid status transition from " + currentStatus + " to " + targetStatus);
        }

        order.setStatus(targetStatus);
        if (targetStatus == Order.OrderStatus.CANCELLED) {
            restoreOrderStock(order);
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String actor = auth != null ? auth.getName() : "admin";
        addTimelineEntry(order, targetStatus,
                note != null && !note.isBlank() ? note.trim() : "Statut mis à jour vers " + targetStatus,
                actor);

        return mapToDTO(orderRepository.save(order));
    }

    @Transactional
    public OrderDTO cancelOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(auth -> auth.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !order.getUser().getId().equals(userDetails.getId())) {
            throw new AccessDeniedException("You don't have permission to cancel this order");
        }

        if (!isAdmin && order.getStatus() != Order.OrderStatus.PENDING && order.getStatus() != Order.OrderStatus.CONFIRMED) {
            throw new IllegalStateException("Only pending or confirmed orders can be cancelled");
        }

        if (order.getStatus() == Order.OrderStatus.SHIPPED
                || order.getStatus() == Order.OrderStatus.DELIVERED
                || order.getStatus() == Order.OrderStatus.CANCELLED) {
            throw new IllegalStateException("Cannot cancel an order in status " + order.getStatus());
        }

        order.setStatus(Order.OrderStatus.CANCELLED);
        restoreOrderStock(order);
        addTimelineEntry(order, Order.OrderStatus.CANCELLED, "Commande annulée par " + userDetails.getUsername(), userDetails.getUsername());

        return mapToDTO(orderRepository.save(order));
    }

    private void restoreOrderStock(Order order) {
        for (OrderItem item : order.getOrderItems()) {
            inventoryService.restoreStock(item.getProduct().getId(), item.getQuantity(),
                    "Annulation commande #" + order.getId());
        }
        notificationService.createNotification(
                Notification.NotificationType.ORDER_CANCELLED,
                "Commande annulée #" + order.getId(),
                "La commande #" + order.getId() + " a été annulée et le stock a été restauré.",
                order.getId(),
                "ORDER");
    }

    private void addTimelineEntry(Order order, Order.OrderStatus status, String note, String changedBy) {
        OrderStatusHistory history = new OrderStatusHistory();
        history.setStatus(status);
        history.setNote(note);
        history.setChangedBy(changedBy);
        order.addStatusHistory(history);
    }

    public OrderDTO mapToDTO(Order order) {
        OrderDTO dto = new OrderDTO();
        dto.setId(order.getId());
        dto.setUserId(order.getUser().getId());
        dto.setUsername(order.getUser().getUsername());
        dto.setCustomerEmail(order.getUser().getEmail());
        dto.setCustomerFullName(order.getUser().getFullName());
        dto.setTotalAmount(order.getTotalAmount());
        dto.setShippingCost(order.getShippingCost() != null ? order.getShippingCost() : BigDecimal.ZERO);
        dto.setStatus(order.getStatus().name());
        dto.setShippingName(order.getShippingName());
        dto.setShippingPhone(order.getShippingPhone());
        dto.setShippingAddress(order.getShippingAddress());
        dto.setShippingCity(order.getShippingCity());
        dto.setShippingPostalCode(order.getShippingPostalCode());
        dto.setNotes(order.getNotes());
        dto.setCreatedAt(order.getCreatedAt());

        List<OrderItemDTO> itemDTOs = order.getOrderItems().stream()
                .map(this::mapItemToDTO)
                .collect(Collectors.toList());
        dto.setItems(itemDTOs);

        BigDecimal subtotal = itemDTOs.stream()
                .map(OrderItemDTO::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        dto.setSubtotal(subtotal);

        if (order.getPayment() != null) {
            dto.setPaymentStatus(order.getPayment().getStatus().name());
            dto.setPaymentMethod(order.getPayment().getPaymentMethod());
        }

        List<OrderStatusHistoryDTO> timeline = order.getStatusHistory() == null ? List.of()
                : order.getStatusHistory().stream()
                .map(h -> new OrderStatusHistoryDTO(h.getId(), h.getStatus().name(), h.getNote(), h.getChangedBy(), h.getCreatedAt()))
                .collect(Collectors.toList());
        dto.setTimeline(timeline);

        return dto;
    }

    private OrderItemDTO mapItemToDTO(OrderItem item) {
        OrderItemDTO dto = new OrderItemDTO();
        dto.setId(item.getId());
        dto.setProductId(item.getProduct().getId());
        dto.setProductName(item.getProduct().getName());
        dto.setQuantity(item.getQuantity());
        dto.setPrice(item.getPrice());
        dto.setSubtotal(item.getSubtotal());
        return dto;
    }
}
