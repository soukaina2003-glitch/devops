package com.ecommerce.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "store_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class StoreSettings {

    @Id
    private Long id = 1L;

    @Column(name = "store_name", nullable = false, length = 120)
    private String storeName = "EcomFlow";

    @Column(name = "store_logo_url", length = 500)
    private String storeLogoUrl = "";

    @Column(name = "store_email", length = 150)
    private String storeEmail = "contact@ecomflow.ma";

    @Column(name = "store_description", length = 500)
    private String storeDescription = "Plateforme E-Commerce & Gestion de Stock professionnelle";

    @Column(nullable = false, length = 10)
    private String currency = "MAD";

    @Column(nullable = false, length = 10)
    private String language = "fr";

    @Column(name = "shipping_fee", precision = 10, scale = 2)
    private BigDecimal shippingFee = BigDecimal.ZERO;

    @Column(name = "free_shipping_threshold", precision = 10, scale = 2)
    private BigDecimal freeShippingThreshold = new BigDecimal("500.00");

    @Column(name = "default_low_stock_threshold", nullable = false)
    private Integer defaultLowStockThreshold = 10;

    @Column(name = "updated_at")
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
