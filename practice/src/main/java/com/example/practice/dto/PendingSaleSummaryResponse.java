package com.example.practice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PendingSaleSummaryResponse {

    private long pendingCount;
    private BigDecimal pendingAmount;
    private long overdueCount;
    private LocalDateTime oldestCreatedAt;

    public PendingSaleSummaryResponse(
            long pendingCount,
            BigDecimal pendingAmount,
            long overdueCount,
            LocalDateTime oldestCreatedAt
    ) {
        this.pendingCount = pendingCount;
        this.pendingAmount = pendingAmount;
        this.overdueCount = overdueCount;
        this.oldestCreatedAt = oldestCreatedAt;
    }

    public long getPendingCount() { return pendingCount; }
    public BigDecimal getPendingAmount() { return pendingAmount; }
    public long getOverdueCount() { return overdueCount; }
    public LocalDateTime getOldestCreatedAt() { return oldestCreatedAt; }
}
