package com.example.practice.exception;

import com.example.practice.dto.StockConflictDetail;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ErrorResponse {

    private final int status;
    private final String message;
    private final LocalDateTime timestamp;
    private final List<StockConflictDetail> conflicts;

    public ErrorResponse(int status, String message) {
        this(status, message, null);
    }

    public ErrorResponse(int status, String message, List<StockConflictDetail> conflicts) {
        this.status = status;
        this.message = message;
        this.timestamp = LocalDateTime.now();
        this.conflicts = (conflicts == null || conflicts.isEmpty()) ? null : conflicts;
    }

    public int getStatus() { return status; }
    public String getMessage() { return message; }
    public LocalDateTime getTimestamp() { return timestamp; }
    public List<StockConflictDetail> getConflicts() { return conflicts; }
}
