package com.ecommerce.service;

import com.ecommerce.dto.OrderDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.OrderItem;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.User;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private InventoryService inventoryService;
    @Mock
    private PaymentService paymentService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SettingsService settingsService;

    @InjectMocks
    private OrderService orderService;

    private Order sampleOrder(Order.OrderStatus status) {
        User user = new User();
        user.setId(1L);
        user.setUsername("client1");
        user.setEmail("client1@test.ma");

        Category cat = new Category();
        cat.setId(1L);
        cat.setName("Electronics");

        Product product = new Product();
        product.setId(5L);
        product.setName("Laptop");
        product.setPrice(new BigDecimal("1000.00"));
        product.setCategory(cat);

        Order order = new Order();
        order.setId(42L);
        order.setUser(user);
        order.setStatus(status);
        order.setTotalAmount(new BigDecimal("1000.00"));

        OrderItem item = new OrderItem();
        item.setId(1L);
        item.setProduct(product);
        item.setQuantity(1);
        item.setPrice(new BigDecimal("1000.00"));
        order.addOrderItem(item);
        return order;
    }

    @Test
    void updateOrderStatusRejectsInvalidTransition() {
        Order deliveredOrder = sampleOrder(Order.OrderStatus.DELIVERED);
        when(orderRepository.findById(42L)).thenReturn(Optional.of(deliveredOrder));

        assertThrows(IllegalStateException.class,
                () -> orderService.updateOrderStatus(42L, "PENDING", "Revert"));
    }

    @Test
    void updateOrderStatusToCancelledRestoresStock() {
        Order pendingOrder = sampleOrder(Order.OrderStatus.PENDING);
        when(orderRepository.findById(42L)).thenReturn(Optional.of(pendingOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

        OrderDTO dto = orderService.updateOrderStatus(42L, "CANCELLED", "Out of area");

        assertEquals("CANCELLED", dto.getStatus());
        verify(inventoryService).restoreStock(eq(5L), eq(1), any());
    }
}
