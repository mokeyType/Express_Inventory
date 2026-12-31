package com.example.practice.dto;

import java.math.BigDecimal;

public class ProductResponse {

    private int productId;
    private String category;
    private String name;
    private String brand;
    private BigDecimal price;
    private Integer availableStock;
    private Integer reservedStock;
    private Integer physicalStock;
    private Long version;

    public int getProductId() { return productId; }
    public void setProductId(int productId) { this.productId = productId; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public Integer getAvailableStock() { return availableStock; }
    public void setAvailableStock(Integer availableStock) { this.availableStock = availableStock; }

    public Integer getReservedStock() { return reservedStock; }
    public void setReservedStock(Integer reservedStock) { this.reservedStock = reservedStock; }

    public Integer getPhysicalStock() { return physicalStock; }
    public void setPhysicalStock(Integer physicalStock) { this.physicalStock = physicalStock; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
