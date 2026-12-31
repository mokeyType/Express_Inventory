package com.example.practice.dto;

import java.time.LocalDateTime;

public class PaymentSettingsResponse {

    private String upiId;
    private String payeeName;
    private boolean upiEnabled;
    private boolean configured;
    private LocalDateTime updatedAt;

    public PaymentSettingsResponse() {}

    public PaymentSettingsResponse(
            String upiId,
            String payeeName,
            boolean upiEnabled,
            boolean configured,
            LocalDateTime updatedAt
    ) {
        this.upiId = upiId;
        this.payeeName = payeeName;
        this.upiEnabled = upiEnabled;
        this.configured = configured;
        this.updatedAt = updatedAt;
    }

    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }

    public String getPayeeName() { return payeeName; }
    public void setPayeeName(String payeeName) { this.payeeName = payeeName; }

    public boolean isUpiEnabled() { return upiEnabled; }
    public void setUpiEnabled(boolean upiEnabled) { this.upiEnabled = upiEnabled; }

    public boolean isConfigured() { return configured; }
    public void setConfigured(boolean configured) { this.configured = configured; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
