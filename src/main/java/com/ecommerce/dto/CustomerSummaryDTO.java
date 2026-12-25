package com.ecommerce.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CustomerSummaryDTO {
    private Long id;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private String city;
    private String country;
    private Boolean enabled;
    private Long totalOrders;
    private BigDecimal totalSpending;
    private List<String> roles;
    private LocalDateTime createdAt;
}
