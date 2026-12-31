package com.example.practice.dto;

import com.example.practice.Entity.PaymentMethod;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

@Schema(description = "Request to initiate a pending sale and reserve stock")
public class InitiateSaleRequest {

    @Schema(description = "Payment method selected for checkout", example = "UPI")
    @NotNull(message = "Payment method must not be null")
    private PaymentMethod paymentMethod;

    @Schema(description = "Products and quantities to reserve")
    @NotEmpty(message = "Sale must have at least one item")
    @Valid
    private List<SaleItemRequest> items;

    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }

    public List<SaleItemRequest> getItems() { return items; }
    public void setItems(List<SaleItemRequest> items) { this.items = items; }
}
