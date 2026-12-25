package com.ecommerce.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderRequest {

    @NotEmpty(message = "Order must contain at least one item")
    @Valid
    private List<OrderItemRequest> items;

    @NotNull(message = "Payment method is required")
    private String paymentMethod;

    @Size(max = 120)
    private String shippingName;

    @Size(max = 30)
    private String shippingPhone;

    @Size(max = 255)
    private String shippingAddress;

    @Size(max = 100)
    private String shippingCity;

    @Size(max = 20)
    private String shippingPostalCode;

    @Size(max = 500)
    private String notes;
}
