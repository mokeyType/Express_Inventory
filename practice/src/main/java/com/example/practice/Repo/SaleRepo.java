package com.example.practice.Repo;

import com.example.practice.Entity.Sale;
import com.example.practice.Entity.SaleStatus;
import com.example.practice.Entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SaleRepo extends JpaRepository<Sale, Integer> {

    Optional<Sale> findBySaleIdAndOwner(int saleId, User owner);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Sale> findWithLockBySaleIdAndOwner(int saleId, User owner);

    Optional<Sale> findByOwnerAndIdempotencyKey(User owner, String idempotencyKey);

    Page<Sale> findByOwnerAndStatus(User owner, SaleStatus status, Pageable pageable);

    List<Sale> findBySaleDateAndOwnerAndStatus(LocalDate date, User owner, SaleStatus status);

    Page<Sale> findBySaleDateBetweenAndOwnerAndStatus(
            LocalDate start, LocalDate end, User owner, SaleStatus status, Pageable pageable);

    @Query("""
            SELECT COUNT(s), COALESCE(SUM(s.totalAmount), 0), MIN(s.createdAt)
            FROM Sale s
            WHERE s.owner = :owner AND s.status = :status
            """)
    List<Object[]> summarizeByOwnerAndStatus(
            @Param("owner") User owner,
            @Param("status") SaleStatus status);

    @Query("""
            SELECT COUNT(s)
            FROM Sale s
            WHERE s.owner = :owner
              AND s.status = :status
              AND s.createdAt <= :cutoff
            """)
    long countOlderThanByOwnerAndStatus(
            @Param("owner") User owner,
            @Param("status") SaleStatus status,
            @Param("cutoff") LocalDateTime cutoff);

    @Query("""
            SELECT COALESCE(SUM(s.totalAmount), 0)
            FROM Sale s
            WHERE s.owner = :owner AND s.status = :status
            """)
    BigDecimal sumTotalAmountByOwnerAndStatus(
            @Param("owner") User owner,
            @Param("status") SaleStatus status);
}
