package com.example.practice.service;

import com.example.practice.Entity.Payment;
import com.example.practice.Entity.PaymentMethod;
import com.example.practice.Entity.User;
import com.example.practice.Repo.PaymentRepo;
import com.example.practice.dto.PaymentResponse;
import com.example.practice.exception.BadRequestException;
import com.example.practice.security.AuthUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Service
public class PaymentService {

    @Autowired
    private PaymentRepo paymentRepo;

    @Autowired
    private AuthUtil authUtil;

    @Transactional(readOnly = true)
    public Page<PaymentResponse> getPayments(
            PaymentMethod paymentMethod,
            Integer saleId,
            LocalDate startDate,
            LocalDate endDate,
            int page,
            int size
    ) {
        User owner = authUtil.getCurrentUser();

        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new BadRequestException("Start date cannot be after end date");
        }

        LocalDateTime startDateTime = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDateTime = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        Pageable pageable = PageRequest.of(page, size, Sort.by("confirmedAt").descending());
        return paymentRepo
                .findFiltered(owner, paymentMethod, saleId, startDateTime, endDateTime, pageable)
                .map(PaymentService::toResponse);
    }

    public static PaymentResponse toResponse(Payment payment) {
        if (payment == null) return null;
        PaymentResponse response = new PaymentResponse();
        response.setPaymentId(payment.getPaymentId());
        response.setSaleId(payment.getSale().getSaleId());
        response.setSaleDate(payment.getSale().getSaleDate());
        response.setSaleTime(payment.getSale().getSaleTime());
        response.setAmount(payment.getAmount());
        response.setPaymentMethod(payment.getPaymentMethod());
        response.setTransactionReference(payment.getTransactionReference());
        response.setPayeeUpiId(payment.getPayeeUpiId());
        if (payment.getConfirmedBy() != null) {
            response.setConfirmedByName(payment.getConfirmedBy().getName());
            response.setConfirmedByEmail(payment.getConfirmedBy().getEmail());
        }
        response.setConfirmedAt(payment.getConfirmedAt());
        return response;
    }
}
