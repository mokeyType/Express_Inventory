package com.example.practice.dto;

import com.example.practice.Entity.PaymentMethod;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ProductReservationResponse {

    private int saleId;
    private int quantity;
    private BigDecimal amount;
    private PaymentMethod paymentMethod;
    private LocalDateTime createdAt;

    public ProductReservationResponse(
            int saleId,
            int quantity,
            BigDecimal amount,
            PaymentMethod paymentMethod,
            LocalDateTime createdAt
    ) {
        this.saleId = saleId;
        this.quantity = quantity;
        this.amount = amount;
        this.paymentMethod = paymentMethod;
        this.createdAt = createdAt;
    }

    public int getSaleId() { return saleId; }
    public int getQuantity() { return quantity; }
    public BigDecimal getAmount() { return amount; }
    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
