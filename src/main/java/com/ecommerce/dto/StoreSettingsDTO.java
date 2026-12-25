package com.ecommerce.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StoreSettingsDTO {
    @NotBlank(message = "Store name is required")
    @Size(max = 120)
    private String storeName;

    @Size(max = 500)
    private String storeLogoUrl;

    @Email(message = "Store email must be valid")
    @Size(max = 150)
    private String storeEmail;

    @Size(max = 500)
    private String storeDescription;

    @NotBlank(message = "Currency is required")
    @Size(max = 10)
    private String currency;

    @NotBlank(message = "Language is required")
    @Size(max = 10)
    private String language;

    @DecimalMin(value = "0.0")
    private BigDecimal shippingFee;

    @DecimalMin(value = "0.0")
    private BigDecimal freeShippingThreshold;

    @Min(value = 1)
    private Integer defaultLowStockThreshold;

    private LocalDateTime updatedAt;
}
