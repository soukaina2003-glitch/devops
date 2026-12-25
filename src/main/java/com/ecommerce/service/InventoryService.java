package com.ecommerce.service;

import com.ecommerce.dto.StockAdjustmentRequest;
import com.ecommerce.dto.StockMovementDTO;
import com.ecommerce.entity.Notification;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.StockMovement;
import com.ecommerce.exception.InsufficientStockException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InventoryService {

    private static final Logger logger = LoggerFactory.getLogger(InventoryService.class);
    private static final int DEFAULT_LOW_STOCK_THRESHOLD = 10;

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final NotificationService notificationService;

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void updateStock(Long productId, Integer newStockQuantity) {
        logger.info("Updating stock for product: {} to {}", productId, newStockQuantity);
        if (newStockQuantity == null || newStockQuantity < 0) {
            throw new IllegalArgumentException("Stock quantity cannot be negative");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        int previousStock = product.getStockQuantity();
        product.setStockQuantity(newStockQuantity);
        productRepository.save(product);

        recordMovement(product, StockMovement.MovementType.ADJUSTMENT,
                Math.abs(newStockQuantity - previousStock), previousStock, newStockQuantity,
                "Direct stock level update");
        checkAndNotifyStockAlert(product);
        logger.info("Stock updated successfully for product: {}", productId);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public StockMovementDTO adjustStock(Long productId, StockAdjustmentRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        StockMovement.MovementType type = StockMovement.MovementType.valueOf(request.getType().toUpperCase());
        int previousStock = product.getStockQuantity();
        int quantity = request.getQuantity();
        int newStock;

        switch (type) {
            case STOCK_IN, RETURN -> {
                if (quantity <= 0) {
                    throw new IllegalArgumentException("Quantity must be greater than 0");
                }
                newStock = previousStock + quantity;
            }
            case STOCK_OUT, SALE -> {
                if (quantity <= 0) {
                    throw new IllegalArgumentException("Quantity must be greater than 0");
                }
                if (previousStock < quantity) {
                    throw new InsufficientStockException(product.getName(), quantity, previousStock);
                }
                newStock = previousStock - quantity;
            }
            case ADJUSTMENT -> {
                newStock = quantity;
                quantity = Math.abs(newStock - previousStock);
            }
            default -> throw new IllegalArgumentException("Unsupported movement type: " + request.getType());
        }

        product.setStockQuantity(newStock);
        productRepository.save(product);

        StockMovement saved = recordMovement(product, type, quantity, previousStock, newStock,
                request.getReason() != null && !request.getReason().isBlank()
                        ? request.getReason().trim()
                        : "Manual inventory adjustment");
        checkAndNotifyStockAlert(product);
        return mapMovementToDTO(saved);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void updateThreshold(Long productId, Integer threshold) {
        if (threshold == null || threshold < 0) {
            throw new IllegalArgumentException("Threshold cannot be negative");
        }
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));
        product.setLowStockThreshold(threshold);
        productRepository.save(product);
        checkAndNotifyStockAlert(product);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void deductStock(Long productId, Integer quantity) {
        deductStock(productId, quantity, "Order placement");
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void deductStock(Long productId, Integer quantity, String reason) {
        logger.debug("Deducting {} units from product: {}", quantity, productId);

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        if (product.getStockQuantity() < quantity) {
            throw new InsufficientStockException(
                    product.getName(),
                    quantity,
                    product.getStockQuantity());
        }

        int previousStock = product.getStockQuantity();
        int newStock = previousStock - quantity;
        product.setStockQuantity(newStock);
        productRepository.save(product);

        recordMovement(product, StockMovement.MovementType.SALE, quantity, previousStock, newStock, reason);
        checkAndNotifyStockAlert(product);
        logger.debug("Stock deducted successfully for product: {}", productId);
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void restoreStock(Long productId, Integer quantity) {
        restoreStock(productId, quantity, "Order cancellation / return");
    }

    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public void restoreStock(Long productId, Integer quantity, String reason) {
        logger.info("Restoring {} units to product: {}", quantity, productId);

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        int previousStock = product.getStockQuantity();
        int newStock = previousStock + quantity;
        product.setStockQuantity(newStock);
        productRepository.save(product);

        recordMovement(product, StockMovement.MovementType.RETURN, quantity, previousStock, newStock, reason);
        logger.info("Stock restored successfully for product: {}", productId);
    }

    public void validateStock(Long productId, Integer quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        if (!Boolean.TRUE.equals(product.getAvailable())) {
            throw new IllegalStateException("Product '" + product.getName() + "' is currently unavailable");
        }

        if (product.getStockQuantity() < quantity) {
            throw new InsufficientStockException(
                    product.getName(),
                    quantity,
                    product.getStockQuantity());
        }
    }

    public List<Product> getLowStockProducts() {
        return productRepository.findByStockQuantityLessThan(DEFAULT_LOW_STOCK_THRESHOLD);
    }

    public Page<StockMovementDTO> getStockMovements(String type, Long productId, String search,
            LocalDateTime startDate, LocalDateTime endDate, Pageable pageable) {
        StockMovement.MovementType movementType = null;
        if (type != null && !type.isBlank() && !type.equalsIgnoreCase("ALL")) {
            movementType = StockMovement.MovementType.valueOf(type.toUpperCase());
        }
        String normalizedSearch = search == null || search.isBlank() ? null : search.trim();
        return stockMovementRepository.findByFilters(movementType, productId, normalizedSearch, startDate, endDate, pageable)
                .map(this::mapMovementToDTO);
    }

    public List<StockMovementDTO> getProductMovements(Long productId) {
        return stockMovementRepository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .map(this::mapMovementToDTO)
                .collect(Collectors.toList());
    }

    public Map<String, Object> getInventorySummary() {
        List<Product> products = productRepository.findAll();
        long totalStockUnits = products.stream()
                .mapToLong(p -> p.getStockQuantity() != null ? p.getStockQuantity() : 0)
                .sum();
        long outOfStock = products.stream()
                .filter(p -> p.getStockQuantity() == null || p.getStockQuantity() == 0)
                .count();
        long lowStock = products.stream()
                .filter(p -> {
                    int stock = p.getStockQuantity() != null ? p.getStockQuantity() : 0;
                    int threshold = p.getLowStockThreshold() != null ? p.getLowStockThreshold() : DEFAULT_LOW_STOCK_THRESHOLD;
                    return stock > 0 && stock <= threshold;
                })
                .count();
        BigDecimal inventoryValue = products.stream()
                .map(p -> p.getPrice().multiply(BigDecimal.valueOf(p.getStockQuantity() != null ? p.getStockQuantity() : 0)))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalStockUnits", totalStockUnits);
        summary.put("lowStockCount", lowStock);
        summary.put("outOfStockCount", outOfStock);
        summary.put("inStockCount", products.size() - outOfStock - lowStock);
        summary.put("inventoryValue", inventoryValue);
        return summary;
    }

    private StockMovement recordMovement(Product product, StockMovement.MovementType type,
            int quantity, int previousStock, int newStock, String reason) {
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setMovementType(type);
        movement.setQuantity(quantity);
        movement.setPreviousStock(previousStock);
        movement.setNewStock(newStock);
        movement.setReason(reason);
        movement.setPerformedBy(resolveCurrentUsername());
        return stockMovementRepository.save(movement);
    }

    private void checkAndNotifyStockAlert(Product product) {
        if (notificationService == null) return;
        int stock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
        int threshold = product.getLowStockThreshold() != null ? product.getLowStockThreshold() : DEFAULT_LOW_STOCK_THRESHOLD;

        if (stock == 0) {
            notificationService.createNotification(
                    Notification.NotificationType.OUT_OF_STOCK,
                    "Rupture de stock : " + product.getName(),
                    "Le produit '" + product.getName() + "' (SKU: " + product.getSku() + ") est en rupture de stock.",
                    product.getId(),
                    "PRODUCT");
        } else if (stock <= threshold) {
            notificationService.createNotification(
                    Notification.NotificationType.LOW_STOCK,
                    "Stock faible : " + product.getName(),
                    "Le produit '" + product.getName() + "' n'a plus que " + stock + " unité(s) (seuil : " + threshold + ").",
                    product.getId(),
                    "PRODUCT");
        }
    }

    private String resolveCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "system";
    }

    public StockMovementDTO mapMovementToDTO(StockMovement m) {
        StockMovementDTO dto = new StockMovementDTO();
        dto.setId(m.getId());
        dto.setProductId(m.getProduct().getId());
        dto.setProductName(m.getProduct().getName());
        dto.setProductSku(m.getProduct().getSku());
        dto.setMovementType(m.getMovementType().name());
        dto.setQuantity(m.getQuantity());
        dto.setPreviousStock(m.getPreviousStock());
        dto.setNewStock(m.getNewStock());
        dto.setReason(m.getReason());
        dto.setPerformedBy(m.getPerformedBy());
        dto.setCreatedAt(m.getCreatedAt());
        return dto;
    }
}
