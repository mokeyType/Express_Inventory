package com.example.practice.dto;

import com.example.practice.Entity.PaymentMethod;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

@Schema(description = "Switch payment method on a pending sale")
public class SwitchPaymentMethodRequest {

    @NotNull(message = "Payment method must not be null")
    private PaymentMethod paymentMethod;

    @Schema(description = "Required when switching away from UPI to confirm no payment was received")
    private Boolean confirmNoPaymentReceived;

    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }

    public Boolean getConfirmNoPaymentReceived() { return confirmNoPaymentReceived; }
    public void setConfirmNoPaymentReceived(Boolean confirmNoPaymentReceived) {
        this.confirmNoPaymentReceived = confirmNoPaymentReceived;
    }
}
