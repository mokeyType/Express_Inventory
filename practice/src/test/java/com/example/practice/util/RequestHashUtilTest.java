package com.example.practice.util;

import com.example.practice.Entity.PaymentMethod;
import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

class RequestHashUtilTest {

    @Test
    void producesIdenticalHashRegardlessOfItemInsertionOrder() {
        Map<Integer, Long> first = new LinkedHashMap<>();
        first.put(102, 2L);
        first.put(101, 3L);

        Map<Integer, Long> second = new LinkedHashMap<>();
        second.put(101, 3L);
        second.put(102, 2L);

        assertEquals(
                RequestHashUtil.hashInitiateRequest(PaymentMethod.UPI, first),
                RequestHashUtil.hashInitiateRequest(PaymentMethod.UPI, second)
        );
    }

    @Test
    void producesDifferentHashWhenPaymentMethodOrQuantityDiffers() {
        Map<Integer, Long> base = Map.of(101, 3L);
        Map<Integer, Long> changedQty = Map.of(101, 4L);

        String hashUpi = RequestHashUtil.hashInitiateRequest(PaymentMethod.UPI, base);
        String hashCash = RequestHashUtil.hashInitiateRequest(PaymentMethod.CASH, base);
        String hashQty = RequestHashUtil.hashInitiateRequest(PaymentMethod.UPI, changedQty);

        assertNotEquals(hashUpi, hashCash);
        assertNotEquals(hashUpi, hashQty);
    }
}
