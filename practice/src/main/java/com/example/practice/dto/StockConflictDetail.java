package com.example.practice.dto;

public class StockConflictDetail {

    private final int productId;
    private final String productName;
    private final int requestedQuantity;
    private final int availableQuantity;

    public StockConflictDetail(
            int productId,
            String productName,
            int requestedQuantity,
            int availableQuantity
    ) {
        this.productId = productId;
        this.productName = productName;
        this.requestedQuantity = requestedQuantity;
        this.availableQuantity = availableQuantity;
    }

    public int getProductId() { return productId; }
    public String getProductName() { return productName; }
    public int getRequestedQuantity() { return requestedQuantity; }
    public int getAvailableQuantity() { return availableQuantity; }
}
