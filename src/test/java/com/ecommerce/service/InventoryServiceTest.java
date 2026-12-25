package com.ecommerce.service;

import com.ecommerce.dto.StockAdjustmentRequest;
import com.ecommerce.dto.StockMovementDTO;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Notification;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.StockMovement;
import com.ecommerce.exception.InsufficientStockException;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.StockMovementRepository;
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
class InventoryServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private InventoryService inventoryService;

    private Product buildProduct(int stock) {
        Category c = new Category();
        c.setId(1L);
        c.setName("Electronics");
        Product p = new Product();
        p.setId(10L);
        p.setName("Headphones");
        p.setSku("SKU-10");
        p.setPrice(new BigDecimal("250.00"));
        p.setStockQuantity(stock);
        p.setLowStockThreshold(5);
        p.setAvailable(true);
        p.setCategory(c);
        return p;
    }

    @Test
    void adjustStockInIncreasesQuantityAndRecordsMovement() {
        Product product = buildProduct(4);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));
        when(stockMovementRepository.save(any(StockMovement.class))).thenAnswer(i -> {
            StockMovement m = i.getArgument(0);
            m.setId(99L);
            return m;
        });

        StockAdjustmentRequest req = new StockAdjustmentRequest("STOCK_IN", 10, "Restock shipment");
        StockMovementDTO result = inventoryService.adjustStock(10L, req);

        assertEquals(4, result.getPreviousStock());
        assertEquals(14, result.getNewStock());
        assertEquals("STOCK_IN", result.getMovementType());
    }

    @Test
    void adjustStockOutThrowsWhenInsufficientAndSendsLowStockAlertOnDeduct() {
        Product product = buildProduct(3);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));

        StockAdjustmentRequest req = new StockAdjustmentRequest("STOCK_OUT", 5, "Damaged");
        assertThrows(InsufficientStockException.class, () -> inventoryService.adjustStock(10L, req));

        when(productRepository.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));
        when(stockMovementRepository.save(any(StockMovement.class))).thenAnswer(i -> i.getArgument(0));

        inventoryService.deductStock(10L, 3, "Order #1");
        assertEquals(0, product.getStockQuantity());
        verify(notificationService).createNotification(
                eq(Notification.NotificationType.OUT_OF_STOCK),
                any(), any(), eq(10L), eq("PRODUCT"));
    }
}
