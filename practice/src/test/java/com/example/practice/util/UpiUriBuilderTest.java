package com.example.practice.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UpiUriBuilderTest {

    @Test
    void buildsProperlyEncodedUpiUriWithTwoDecimalPlainAmount() {
        String uri = UpiUriBuilder.buildUpiUri(
                "shop@upi",
                "Sharma General Store",
                new BigDecimal("500"),
                1001
        );

        assertTrue(uri.startsWith("upi://pay?"));
        assertTrue(uri.contains("pa=shop%40upi"));
        assertTrue(uri.contains("pn=Sharma%20General%20Store"));
        assertTrue(uri.contains("am=500.00"));
        assertTrue(uri.contains("cu=INR"));
        assertTrue(uri.contains("tr=EI1001"));
    }

    @Test
    void rejectsZeroOrNegativeAmount() {
        assertThrows(IllegalArgumentException.class, () ->
                UpiUriBuilder.buildUpiUri("shop@upi", "Shop", BigDecimal.ZERO, 1));
    }

    @Test
    void buildsStableSaleReference() {
        assertEquals("EI42", UpiUriBuilder.buildSaleReference(42));
    }
}
