package com.example.practice.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.List;

@Entity
@Table(name = "product")
@org.hibernate.annotations.Check(constraints = "available_stock >= 0 AND reserved_stock >= 0")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "Product_id")
    private int productId;

    @Column(name = "p_category")
    private String category;

    @Column(name = "p_name")
    private String name;

    @Column(name = "brand")
    private String brand;

    @Column(name = "price", precision = 12, scale = 2, nullable = false)
    private BigDecimal price;

    @Column(name = "available_stock", nullable = false)
    private Integer availableStock = 0;

    @Column(name = "reserved_stock", nullable = false)
    private Integer reservedStock = 0;

    @Version
    @Column(name = "version", nullable = false, columnDefinition = "bigint default 0")
    private Long version = 0L;

    /**
     * Inverted soft-delete flag preserved for backward compatibility with existing TiDB data:
     * true = active product, false = soft-deleted product.
     */
    @Column(name = "is_delete", nullable = false, columnDefinition = "boolean default true")
    private boolean isDelete = true;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User owner;

    @JsonIgnore
    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)
    private List<SalesItem> salesItems;

    public Product() {}

    public Product(String category, String name, String brand, BigDecimal price, Integer availableStock) {
        this.category = category;
        this.name = name;
        this.brand = brand;
        this.price = price;
        this.availableStock = availableStock == null ? 0 : availableStock;
        this.reservedStock = 0;
    }

    public int getProductId() { return productId; }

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

    @Transient
    public Integer getPhysicalStock() {
        return (availableStock == null ? 0 : availableStock)
                + (reservedStock == null ? 0 : reservedStock);
    }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public boolean getIsDelete() { return isDelete; }
    public void setIsDelete(boolean isDelete) { this.isDelete = isDelete; }

    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }

    public List<SalesItem> getSalesItems() { return salesItems; }
    public void setSalesItems(List<SalesItem> salesItems) { this.salesItems = salesItems; }
}
