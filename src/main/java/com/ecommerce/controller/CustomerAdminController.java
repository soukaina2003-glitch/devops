package com.ecommerce.controller;

import com.ecommerce.dto.CustomerSummaryDTO;
import com.ecommerce.dto.OrderDTO;
import com.ecommerce.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/customers")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class CustomerAdminController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<CustomerSummaryDTO>> getAllCustomers(
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(userService.getAllCustomers(search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CustomerSummaryDTO> getCustomerById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getCustomerById(id));
    }

    @GetMapping("/{id}/orders")
    public ResponseEntity<List<OrderDTO>> getCustomerOrders(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getCustomerOrders(id));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<CustomerSummaryDTO> toggleCustomerStatus(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Boolean> payload) {
        Boolean enabled = payload != null ? payload.get("enabled") : null;
        return ResponseEntity.ok(userService.toggleCustomerStatus(id, enabled));
    }
}
