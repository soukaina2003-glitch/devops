package com.ecommerce.service;

import com.ecommerce.dto.DashboardAnalyticsDTO;
import com.ecommerce.dto.OrderDTO;
import com.ecommerce.dto.StockMovementDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.OrderItem;
import com.ecommerce.entity.Product;
import com.ecommerce.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnalyticsService {

    private static final int DEFAULT_LOW_STOCK_THRESHOLD = 10;
    private static final DateTimeFormatter MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final StockMovementRepository stockMovementRepository;
    private final OrderService orderService;
    private final InventoryService inventoryService;

    public DashboardAnalyticsDTO getDashboardAnalytics(String period, LocalDate startDate, LocalDate endDate) {
        List<Product> allProducts = productRepository.findAll();
        List<Category> allCategories = categoryRepository.findAll();
        List<Order> allOrders = orderRepository.findAll();

        LocalDateTime rangeStart = resolveStartDate(period, startDate);
        LocalDateTime rangeEnd = endDate != null ? endDate.atTime(23, 59, 59) : LocalDateTime.now();

        List<Order> filteredOrders = allOrders.stream()
                .filter(o -> o.getCreatedAt() != null
                        && (rangeStart == null || !o.getCreatedAt().isBefore(rangeStart))
                        && !o.getCreatedAt().isAfter(rangeEnd))
                .collect(Collectors.toList());

        List<Order> revenueOrders = filteredOrders.stream()
                .filter(o -> o.getStatus() != Order.OrderStatus.CANCELLED)
                .collect(Collectors.toList());

        BigDecimal totalRevenue = revenueOrders.stream()
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal averageOrderValue = revenueOrders.isEmpty()
                ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(revenueOrders.size()), 2, RoundingMode.HALF_UP);

        long totalStockUnits = allProducts.stream()
                .mapToLong(p -> p.getStockQuantity() != null ? p.getStockQuantity() : 0)
                .sum();

        BigDecimal inventoryValue = allProducts.stream()
                .map(p -> p.getPrice().multiply(BigDecimal.valueOf(p.getStockQuantity() != null ? p.getStockQuantity() : 0)))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long outOfStockCount = allProducts.stream()
                .filter(p -> p.getStockQuantity() == null || p.getStockQuantity() == 0)
                .count();

        long lowStockCount = allProducts.stream()
                .filter(p -> {
                    int stock = p.getStockQuantity() != null ? p.getStockQuantity() : 0;
                    int threshold = p.getLowStockThreshold() != null ? p.getLowStockThreshold() : DEFAULT_LOW_STOCK_THRESHOLD;
                    return stock > 0 && stock <= threshold;
                })
                .count();

        Map<String, Long> orderStatusCounts = new LinkedHashMap<>();
        for (Order.OrderStatus status : Order.OrderStatus.values()) {
            long count = filteredOrders.stream().filter(o -> o.getStatus() == status).count();
            orderStatusCounts.put(status.name(), count);
        }

        // Revenue & orders by month (last 12 months)
        Map<String, DashboardAnalyticsDTO.MonthlyMetricDTO> monthlyMap = new LinkedHashMap<>();
        YearMonth currentMonth = YearMonth.now();
        for (int i = 11; i >= 0; i--) {
            String key = currentMonth.minusMonths(i).format(MONTH_FORMATTER);
            monthlyMap.put(key, new DashboardAnalyticsDTO.MonthlyMetricDTO(key, BigDecimal.ZERO, 0L));
        }
        for (Order order : filteredOrders) {
            if (order.getCreatedAt() == null) continue;
            String monthKey = order.getCreatedAt().format(MONTH_FORMATTER);
            DashboardAnalyticsDTO.MonthlyMetricDTO metric = monthlyMap.get(monthKey);
            if (metric != null) {
                metric.setOrders(metric.getOrders() + 1);
                if (order.getStatus() != Order.OrderStatus.CANCELLED) {
                    metric.setRevenue(metric.getRevenue().add(order.getTotalAmount()));
                }
            }
        }

        // Product & category sales aggregation from real order items
        Map<Long, Long> productUnitsSold = new HashMap<>();
        Map<Long, BigDecimal> productRevenue = new HashMap<>();
        Map<Long, Long> categoryUnitsSold = new HashMap<>();
        Map<Long, BigDecimal> categoryRevenue = new HashMap<>();

        for (Order order : revenueOrders) {
            for (OrderItem item : order.getOrderItems()) {
                Long pid = item.getProduct().getId();
                Long cid = item.getProduct().getCategory().getId();
                BigDecimal sub = item.getSubtotal();
                long qty = item.getQuantity();

                productUnitsSold.merge(pid, qty, Long::sum);
                productRevenue.merge(pid, sub, BigDecimal::add);
                categoryUnitsSold.merge(cid, qty, Long::sum);
                categoryRevenue.merge(cid, sub, BigDecimal::add);
            }
        }

        List<DashboardAnalyticsDTO.CategorySalesDTO> salesByCategory = allCategories.stream()
                .map(c -> new DashboardAnalyticsDTO.CategorySalesDTO(
                        c.getId(),
                        c.getName(),
                        categoryRevenue.getOrDefault(c.getId(), BigDecimal.ZERO),
                        categoryUnitsSold.getOrDefault(c.getId(), 0L),
                        allProducts.stream().filter(p -> p.getCategory().getId().equals(c.getId())).count()
                ))
                .sorted(Comparator.comparing(DashboardAnalyticsDTO.CategorySalesDTO::getRevenue).reversed())
                .collect(Collectors.toList());

        List<DashboardAnalyticsDTO.ProductSalesDTO> productSalesList = allProducts.stream()
                .map(p -> new DashboardAnalyticsDTO.ProductSalesDTO(
                        p.getId(),
                        p.getName(),
                        p.getCategory().getName(),
                        productUnitsSold.getOrDefault(p.getId(), 0L),
                        productRevenue.getOrDefault(p.getId(), BigDecimal.ZERO),
                        p.getStockQuantity(),
                        p.getImageUrl()
                ))
                .collect(Collectors.toList());

        List<DashboardAnalyticsDTO.ProductSalesDTO> topSelling = productSalesList.stream()
                .sorted(Comparator.comparingLong(DashboardAnalyticsDTO.ProductSalesDTO::getUnitsSold).reversed()
                        .thenComparing(DashboardAnalyticsDTO.ProductSalesDTO::getRevenue).reversed())
                .limit(5)
                .collect(Collectors.toList());

        List<DashboardAnalyticsDTO.ProductSalesDTO> leastSelling = productSalesList.stream()
                .sorted(Comparator.comparingLong(DashboardAnalyticsDTO.ProductSalesDTO::getUnitsSold)
                        .thenComparing(DashboardAnalyticsDTO.ProductSalesDTO::getRevenue))
                .limit(5)
                .collect(Collectors.toList());

        List<OrderDTO> recentOrders = allOrders.stream()
                .sorted(Comparator.comparing(Order::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(orderService::mapToDTO)
                .collect(Collectors.toList());

        List<DashboardAnalyticsDTO.LowStockItemDTO> lowStockAlerts = allProducts.stream()
                .filter(p -> {
                    int stock = p.getStockQuantity() != null ? p.getStockQuantity() : 0;
                    int threshold = p.getLowStockThreshold() != null ? p.getLowStockThreshold() : DEFAULT_LOW_STOCK_THRESHOLD;
                    return stock <= threshold;
                })
                .sorted(Comparator.comparingInt(p -> p.getStockQuantity() != null ? p.getStockQuantity() : 0))
                .map(p -> new DashboardAnalyticsDTO.LowStockItemDTO(
                        p.getId(),
                        p.getName(),
                        p.getSku(),
                        p.getStockQuantity(),
                        p.getLowStockThreshold() != null ? p.getLowStockThreshold() : DEFAULT_LOW_STOCK_THRESHOLD,
                        p.getCategory().getName()
                ))
                .collect(Collectors.toList());

        List<StockMovementDTO> recentActivities = stockMovementRepository.findTop10ByOrderByCreatedAtDesc().stream()
                .map(inventoryService::mapMovementToDTO)
                .collect(Collectors.toList());

        DashboardAnalyticsDTO dto = new DashboardAnalyticsDTO();
        dto.setTotalProducts(allProducts.size());
        dto.setTotalCategories(allCategories.size());
        dto.setTotalOrders(filteredOrders.size());
        dto.setTotalCustomers(userRepository.count());
        dto.setTotalRevenue(totalRevenue);
        dto.setAverageOrderValue(averageOrderValue);
        dto.setInventoryValue(inventoryValue);
        dto.setTotalStockUnits(totalStockUnits);
        dto.setLowStockProductsCount(lowStockCount);
        dto.setOutOfStockProductsCount(outOfStockCount);
        dto.setInStockProductsCount(allProducts.size() - lowStockCount - outOfStockCount);
        dto.setOrderStatusCounts(orderStatusCounts);
        dto.setRevenueByMonth(new ArrayList<>(monthlyMap.values()));
        dto.setSalesByCategory(salesByCategory);
        dto.setTopSellingProducts(topSelling);
        dto.setLeastSellingProducts(leastSelling);
        dto.setRecentOrders(recentOrders);
        dto.setLowStockAlerts(lowStockAlerts);
        dto.setRecentActivities(recentActivities);
        return dto;
    }

    private LocalDateTime resolveStartDate(String period, LocalDate startDate) {
        if (startDate != null) {
            return startDate.atStartOfDay();
        }
        if (period == null || period.isBlank() || period.equalsIgnoreCase("all")) {
            return null;
        }
        return switch (period.toLowerCase()) {
            case "today" -> LocalDate.now().atStartOfDay();
            case "7d" -> LocalDate.now().minusDays(6).atStartOfDay();
            case "30d" -> LocalDate.now().minusDays(29).atStartOfDay();
            case "12m" -> LocalDate.now().minusMonths(11).withDayOfMonth(1).atStartOfDay();
            default -> null;
        };
    }
}
