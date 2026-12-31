package com.example.practice.Repo;

import com.example.practice.Entity.PaymentSettings;
import com.example.practice.Entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentSettingsRepo extends JpaRepository<PaymentSettings, Long> {
    Optional<PaymentSettings> findByOwner(User owner);
}
