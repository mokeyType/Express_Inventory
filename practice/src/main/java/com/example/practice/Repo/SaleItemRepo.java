package com.example.practice.Repo;

import com.example.practice.Entity.SaleStatus;
import com.example.practice.Entity.SalesItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface SaleItemRepo extends JpaRepository<SalesItem, Integer> {

    List<SalesItem> findByProduct_ProductIdAndSale_Status(int productId, SaleStatus status);

    @Query("""
            SELECT item FROM SalesItem item
            JOIN FETCH item.sale s
            WHERE item.product.productId = :productId
              AND s.status = :status
            ORDER BY s.createdAt ASC
            """)
    List<SalesItem> findWithSaleByProductIdAndStatus(
            @Param("productId") int productId,
            @Param("status") SaleStatus status);

    boolean existsByProduct_ProductId(int productId);

    @Query("select coalesce(sum(item.amount), 0) from SalesItem item where item.sale.saleId = :saleId")
    BigDecimal sumAmountBySaleId(@Param("saleId") int saleId);

    int countBySale_SaleId(int saleId);
}
