package com.example.practice.service;

import com.example.practice.Entity.PaymentMethod;
import com.example.practice.Entity.PaymentSettings;
import com.example.practice.Entity.Product;
import com.example.practice.Entity.SaleStatus;
import com.example.practice.Entity.User;
import com.example.practice.Repo.PaymentRepo;
import com.example.practice.Repo.PaymentSettingsRepo;
import com.example.practice.Repo.ProductRepo;
import com.example.practice.Repo.SaleItemRepo;
import com.example.practice.Repo.SaleRepo;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.ConfirmSaleRequest;
import com.example.practice.dto.InitiateSaleRequest;
import com.example.practice.dto.SaleItemRequest;
import com.example.practice.dto.SaleResponse;
import com.example.practice.exception.ConflictException;
import com.example.practice.exception.InsufficientStockException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest(properties = {
        "app.oauth.success-redirect=http://localhost/success",
        "app.oauth.failure-redirect=http://localhost/failure",
        "app.cors.allowed-origins=http://localhost:5173",
        "spring.mail.username=test@example.com"
})
class PaymentReservationIntegrationTest {

    @MockitoBean private JavaMailSender javaMailSender;

    @Autowired private SalesService salesService;
    @Autowired private ProductRepo productRepo;
    @Autowired private UserRepo userRepo;
    @Autowired private PaymentSettingsRepo paymentSettingsRepo;
    @Autowired private PaymentRepo paymentRepo;
    @Autowired private SaleRepo saleRepo;
    @Autowired private SaleItemRepo saleItemRepo;

    private User owner;
    private Product product;

    @BeforeEach
    void setup() {
        paymentRepo.deleteAll();
        saleItemRepo.deleteAll();
        saleRepo.deleteAll();
        paymentSettingsRepo.deleteAll();
        productRepo.deleteAll();
        userRepo.deleteAll();

        owner = new User();
        owner.setName("Shop Owner");
        owner.setEmail("owner@example.com");
        owner.setPassword("encoded");
        owner.setRole(User.Role.USER);
        owner.setAuthProvider(User.AuthProvider.LOCAL);
        owner = userRepo.save(owner);

        PaymentSettings settings = new PaymentSettings();
        settings.setOwner(owner);
        settings.setUpiId("shop@upi");
        settings.setPayeeName("Test Shop");
        settings.setUpiEnabled(true);
        paymentSettingsRepo.save(settings);

        product = new Product("Electronics", "Earbuds", "OnePlus", new BigDecimal("100.00"), 10);
        product.setOwner(owner);
        product = productRepo.save(product);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(owner, null, owner.getAuthorities()));
    }

    private InitiateSaleRequest makeRequest(PaymentMethod method, int qty) {
        SaleItemRequest item = new SaleItemRequest();
        item.setProductId(product.getProductId());
        item.setQuantity(qty);
        InitiateSaleRequest req = new InitiateSaleRequest();
        req.setPaymentMethod(method);
        req.setItems(List.of(item));
        return req;
    }

    @Test
    void upiLifecycleReservesConsumesAndPreventsDuplicatePayment() {
        String key = UUID.randomUUID().toString();
        SaleResponse pending = salesService.initiateSale(makeRequest(PaymentMethod.UPI, 3), key);

        assertEquals(SaleStatus.PENDING, pending.getStatus());
        assertNotNull(pending.getUpiUri());

        Product afterReserve = productRepo.findById(product.getProductId()).orElseThrow();
        assertEquals(7, afterReserve.getAvailableStock());
        assertEquals(3, afterReserve.getReservedStock());

        // Idempotent initiation replay returns same sale without reserving again
        SaleResponse replay = salesService.initiateSale(makeRequest(PaymentMethod.UPI, 3), key);
        assertEquals(pending.getSaleId(), replay.getSaleId());
        assertEquals(3, productRepo.findById(product.getProductId()).orElseThrow().getReservedStock());

        // Reusing key with different payload throws 409 Conflict
        assertThrows(ConflictException.class, () ->
                salesService.initiateSale(makeRequest(PaymentMethod.CASH, 3), key));

        // Confirm consumes reserved stock ONLY and creates exactly 1 Payment
        ConfirmSaleRequest confirm = new ConfirmSaleRequest();
        confirm.setPaymentReceived(true);
        confirm.setTransactionReference("632819273641");
        SaleResponse completed = salesService.confirmSale(pending.getSaleId(), confirm);
        assertEquals(SaleStatus.COMPLETED, completed.getStatus());

        Product afterConfirm = productRepo.findById(product.getProductId()).orElseThrow();
        assertEquals(7, afterConfirm.getAvailableStock());
        assertEquals(0, afterConfirm.getReservedStock());
        assertEquals(1, paymentRepo.count());

        // Duplicate confirmation is idempotent
        SaleResponse confirmReplay = salesService.confirmSale(pending.getSaleId(), confirm);
        assertEquals(SaleStatus.COMPLETED, confirmReplay.getStatus());
        assertEquals(1, paymentRepo.count());

        // Cannot cancel a completed sale
        assertThrows(ConflictException.class, () -> salesService.cancelSale(pending.getSaleId()));
    }

    @Test
    void cancelRestoresStockOnceAndBlocksLaterConfirmation() {
        SaleResponse pending = salesService.initiateSale(
                makeRequest(PaymentMethod.CASH, 4), UUID.randomUUID().toString());

        SaleResponse cancelled = salesService.cancelSale(pending.getSaleId());
        assertEquals(SaleStatus.CANCELLED, cancelled.getStatus());
        assertNull(cancelled.getPayment());

        Product afterCancel = productRepo.findById(product.getProductId()).orElseThrow();
        assertEquals(10, afterCancel.getAvailableStock());
        assertEquals(0, afterCancel.getReservedStock());

        // Idempotent cancellation does not double restore
        salesService.cancelSale(pending.getSaleId());
        assertEquals(10, productRepo.findById(product.getProductId()).orElseThrow().getAvailableStock());

        // Cannot confirm a cancelled sale
        ConfirmSaleRequest confirm = new ConfirmSaleRequest();
        confirm.setPaymentReceived(true);
        assertThrows(ConflictException.class, () -> salesService.confirmSale(pending.getSaleId(), confirm));
    }

    @Test
    void insufficientStockThrowsStructuredConflictWithoutPartialReservation() {
        assertThrows(InsufficientStockException.class, () ->
                salesService.initiateSale(makeRequest(PaymentMethod.CASH, 11), UUID.randomUUID().toString()));
        Product unchanged = productRepo.findById(product.getProductId()).orElseThrow();
        assertEquals(10, unchanged.getAvailableStock());
        assertEquals(0, unchanged.getReservedStock());
    }
}
