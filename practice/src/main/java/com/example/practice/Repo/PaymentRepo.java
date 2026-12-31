package com.example.practice.Repo;

import com.example.practice.Entity.Payment;
import com.example.practice.Entity.PaymentMethod;
import com.example.practice.Entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface PaymentRepo extends JpaRepository<Payment, Long> {

    Optional<Payment> findBySale_SaleIdAndOwner(int saleId, User owner);

    Optional<Payment> findByOwnerAndTransactionReference(User owner, String transactionReference);

    @Query("""
            SELECT p FROM Payment p
            WHERE p.owner = :owner
              AND (:paymentMethod IS NULL OR p.paymentMethod = :paymentMethod)
              AND (:saleId IS NULL OR p.sale.saleId = :saleId)
              AND (:startDateTime IS NULL OR p.confirmedAt >= :startDateTime)
              AND (:endDateTime IS NULL OR p.confirmedAt <= :endDateTime)
            """)
    Page<Payment> findFiltered(
            @Param("owner") User owner,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            @Param("saleId") Integer saleId,
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime,
            Pageable pageable
    );
}
