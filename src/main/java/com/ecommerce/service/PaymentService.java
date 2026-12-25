package com.ecommerce.service;

import com.ecommerce.entity.Order;
import com.ecommerce.entity.Payment;
import com.ecommerce.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final Logger logger = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;

    @Transactional
    public Payment processPayment(Order order, String paymentMethod) {
        String normalizedMethod = normalizePaymentMethod(paymentMethod);
        logger.info("Recording pending payment ({}) for order: {}", normalizedMethod, order.getId());

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(order.getTotalAmount());
        payment.setPaymentMethod(normalizedMethod);
        // No external payment gateway integrated: keep payment honestly PENDING until verified/collected
        payment.setStatus(Payment.PaymentStatus.PENDING);

        return paymentRepository.save(payment);
    }

    private String normalizePaymentMethod(String method) {
        if (method == null || method.isBlank()) {
            return "CASH_ON_DELIVERY";
        }
        String upper = method.trim().toUpperCase();
        if (!upper.equals("CASH_ON_DELIVERY") && !upper.equals("BANK_TRANSFER")) {
            throw new IllegalArgumentException(
                    "Unsupported payment method '" + method + "'. Supported methods: CASH_ON_DELIVERY, BANK_TRANSFER");
        }
        return upper;
    }

    public Payment getPaymentByOrderId(Long orderId) {
        return paymentRepository.findByOrderId(orderId)
                .orElse(null);
    }
}
