package com.example.practice.exception;

import com.example.practice.dto.StockConflictDetail;

import java.util.List;

public class InsufficientStockException extends RuntimeException {

    private final List<StockConflictDetail> conflicts;

    public InsufficientStockException(String message, List<StockConflictDetail> conflicts) {
        super(message);
        this.conflicts = conflicts == null ? List.of() : List.copyOf(conflicts);
    }

    public List<StockConflictDetail> getConflicts() {
        return conflicts;
    }
}
