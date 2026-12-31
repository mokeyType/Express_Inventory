package com.example.practice.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(
        name = "sales_items",
        indexes = {
                @Index(name = "idx_sales_items_sale", columnList = "Sale_ID"),
                @Index(name = "idx_sales_items_product_sale", columnList = "Product_ID, Sale_ID")
        }
)
public class SalesItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    private int id;

    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "Sale_ID")
    private Sale sale;

    @ManyToOne
    @JoinColumn(name = "Product_ID")
    private Product product;

    @Column(name = "Quantity")
    private int quantity;

    @Column(name = "Amount", precision = 12, scale = 2, nullable = false)
    private BigDecimal amount;

    @Column(name = "unit_price", precision = 12, scale = 2)
    private BigDecimal unitPrice;

    public SalesItem() {}

    public SalesItem(Sale sale, Product product, int quantity, BigDecimal amount) {
        this.sale = sale;
        this.product = product;
        this.quantity = quantity;
        this.amount = amount;
    }

    public SalesItem(Sale sale, Product product, int quantity, BigDecimal unitPrice, BigDecimal amount) {
        this.sale = sale;
        this.product = product;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.amount = amount;
    }

    public int getId() { return id; }

    public Sale getSale() { return sale; }
    public void setSale(Sale sale) { this.sale = sale; }

    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
}
