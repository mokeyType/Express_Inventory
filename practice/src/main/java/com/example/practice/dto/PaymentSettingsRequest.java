package com.example.practice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(description = "Request to update shopkeeper UPI payment settings")
public class PaymentSettingsRequest {

    @Schema(description = "Shopkeeper UPI ID (e.g. shopname@okicici)", example = "sharmastore@upi")
    @Size(max = 120, message = "UPI ID must be at most 120 characters")
    private String upiId;

    @Schema(description = "Payee or business name displayed on QR", example = "Sharma General Store")
    @Size(max = 120, message = "Payee name must be at most 120 characters")
    private String payeeName;

    @Schema(description = "Whether UPI payments are enabled", example = "true")
    @NotNull(message = "upiEnabled must not be null")
    private Boolean upiEnabled;

    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }

    public String getPayeeName() { return payeeName; }
    public void setPayeeName(String payeeName) { this.payeeName = payeeName; }

    public Boolean getUpiEnabled() { return upiEnabled; }
    public void setUpiEnabled(Boolean upiEnabled) { this.upiEnabled = upiEnabled; }
}
