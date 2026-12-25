package com.ecommerce.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardAnalyticsDTO {
    private long totalProducts;
    private long totalCategories;
    private long totalOrders;
    private long totalCustomers;
    private BigDecimal totalRevenue;
    private BigDecimal averageOrderValue;
    private BigDecimal inventoryValue;
    private long totalStockUnits;
    private long lowStockProductsCount;
    private long outOfStockProductsCount;
    private long inStockProductsCount;

    private Map<String, Long> orderStatusCounts;
    private List<MonthlyMetricDTO> revenueByMonth;
    private List<CategorySalesDTO> salesByCategory;
    private List<ProductSalesDTO> topSellingProducts;
    private List<ProductSalesDTO> leastSellingProducts;
    private List<OrderDTO> recentOrders;
    private List<LowStockItemDTO> lowStockAlerts;
    private List<StockMovementDTO> recentActivities;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyMetricDTO {
        private String month;
        private BigDecimal revenue;
        private long orders;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategorySalesDTO {
        private Long categoryId;
        private String categoryName;
        private BigDecimal revenue;
        private long unitsSold;
        private long productCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductSalesDTO {
        private Long productId;
        private String productName;
        private String categoryName;
        private long unitsSold;
        private BigDecimal revenue;
        private Integer stockQuantity;
        private String imageUrl;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LowStockItemDTO {
        private Long id;
        private String name;
        private String sku;
        private Integer stockQuantity;
        private Integer lowStockThreshold;
        private String categoryName;
    }
}
