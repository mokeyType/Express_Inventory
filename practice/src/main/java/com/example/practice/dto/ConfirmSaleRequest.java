package com.example.practice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(description = "Manual payment confirmation request")
public class ConfirmSaleRequest {

    @Schema(description = "Shopkeeper confirmation that full payment was received", example = "true")
    @NotNull(message = "paymentReceived must not be null")
    @AssertTrue(message = "You must confirm that the full payment has been received")
    private Boolean paymentReceived;

    @Schema(description = "Optional UPI transaction reference (must be omitted for cash)", example = "632819273641")
    @Size(max = 100, message = "Transaction reference must be at most 100 characters")
    private String transactionReference;

    public Boolean getPaymentReceived() { return paymentReceived; }
    public void setPaymentReceived(Boolean paymentReceived) { this.paymentReceived = paymentReceived; }

    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }
}
