package com.ecommerce.service;

import com.ecommerce.dto.DashboardAnalyticsDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.OrderItem;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.User;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.StockMovementRepository;
import com.ecommerce.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private StockMovementRepository stockMovementRepository;
    @Mock
    private OrderService orderService;
    @Mock
    private InventoryService inventoryService;

    @InjectMocks
    private AnalyticsService analyticsService;

    @Test
    void getDashboardAnalyticsAggregatesRealOrdersAndInventory() {
        Category cat = new Category();
        cat.setId(1L);
        cat.setName("Electronics");

        Product p1 = new Product();
        p1.setId(1L);
        p1.setName("Laptop");
        p1.setPrice(new BigDecimal("1000.00"));
        p1.setStockQuantity(5);
        p1.setLowStockThreshold(10);
        p1.setCategory(cat);

        Product p2 = new Product();
        p2.setId(2L);
        p2.setName("Mouse");
        p2.setPrice(new BigDecimal("100.00"));
        p2.setStockQuantity(0);
        p2.setLowStockThreshold(5);
        p2.setCategory(cat);

        User user = new User();
        user.setId(1L);
        user.setUsername("buyer");

        Order order = new Order();
        order.setId(10L);
        order.setUser(user);
        order.setStatus(Order.OrderStatus.DELIVERED);
        order.setTotalAmount(new BigDecimal("1000.00"));
        order.setCreatedAt(LocalDateTime.now());
        OrderItem item = new OrderItem();
        item.setProduct(p1);
        item.setQuantity(1);
        item.setPrice(new BigDecimal("1000.00"));
        order.addOrderItem(item);

        when(productRepository.findAll()).thenReturn(List.of(p1, p2));
        when(categoryRepository.findAll()).thenReturn(List.of(cat));
        when(orderRepository.findAll()).thenReturn(List.of(order));
        when(userRepository.count()).thenReturn(1L);
        when(stockMovementRepository.findTop10ByOrderByCreatedAtDesc()).thenReturn(List.of());

        DashboardAnalyticsDTO dto = analyticsService.getDashboardAnalytics("30d", null, null);

        assertEquals(2L, dto.getTotalProducts());
        assertEquals(1L, dto.getLowStockProductsCount());
        assertEquals(1L, dto.getOutOfStockProductsCount());
        assertEquals(new BigDecimal("1000.00"), dto.getTotalRevenue());
        assertEquals(new BigDecimal("5000.00"), dto.getInventoryValue());
    }
}
