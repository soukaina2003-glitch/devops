package com.ecommerce.controller;

import com.ecommerce.dto.StockAdjustmentRequest;
import com.ecommerce.dto.StockMovementDTO;
import com.ecommerce.dto.StockUpdateRequest;
import com.ecommerce.entity.Product;
import com.ecommerce.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/inventory")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class InventoryController {

    private final InventoryService inventoryService;

    @PutMapping("/{productId}")
    public ResponseEntity<Map<String, String>> updateStock(
            @PathVariable Long productId,
            @Valid @RequestBody StockUpdateRequest request) {
        inventoryService.updateStock(productId, request.getStockQuantity());

        Map<String, String> response = new HashMap<>();
        response.put("message", "Stock updated successfully");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{productId}/adjust")
    public ResponseEntity<StockMovementDTO> adjustStock(
            @PathVariable Long productId,
            @Valid @RequestBody StockAdjustmentRequest request) {
        return ResponseEntity.ok(inventoryService.adjustStock(productId, request));
    }

    @PutMapping("/{productId}/threshold")
    public ResponseEntity<Map<String, String>> updateThreshold(
            @PathVariable Long productId,
            @RequestBody Map<String, Integer> payload) {
        Integer threshold = payload.get("lowStockThreshold");
        inventoryService.updateThreshold(productId, threshold);
        return ResponseEntity.ok(Map.of("message", "Low stock threshold updated"));
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary() {
        return ResponseEntity.ok(inventoryService.getInventorySummary());
    }

    @GetMapping("/movements")
    public ResponseEntity<Page<StockMovementDTO>> getMovements(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.atTime(23, 59, 59) : null;
        return ResponseEntity.ok(inventoryService.getStockMovements(type, productId, search, start, end, pageable));
    }

    @GetMapping("/movements/product/{productId}")
    public ResponseEntity<List<StockMovementDTO>> getProductMovements(@PathVariable Long productId) {
        return ResponseEntity.ok(inventoryService.getProductMovements(productId));
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<Map<String, Object>>> getLowStockProducts() {
        List<Product> lowStockProducts = inventoryService.getLowStockProducts();

        List<Map<String, Object>> response = lowStockProducts.stream()
                .map(product -> {
                    Map<String, Object> productMap = new HashMap<>();
                    productMap.put("id", product.getId());
                    productMap.put("name", product.getName());
                    productMap.put("sku", product.getSku());
                    productMap.put("stockQuantity", product.getStockQuantity());
                    productMap.put("lowStockThreshold", product.getLowStockThreshold() != null ? product.getLowStockThreshold() : 10);
                    productMap.put("categoryName", product.getCategory().getName());
                    return productMap;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }
}
