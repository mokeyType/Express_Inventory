package com.example.practice.service;

import com.example.practice.Entity.PaymentMethod;
import com.example.practice.Entity.Product;
import com.example.practice.Entity.SaleStatus;
import com.example.practice.Entity.User;
import com.example.practice.Repo.PaymentRepo;
import com.example.practice.Repo.ProductRepo;
import com.example.practice.Repo.SaleItemRepo;
import com.example.practice.Repo.SaleRepo;
import com.example.practice.dto.InitiateSaleRequest;
import com.example.practice.dto.SaleItemRequest;
import com.example.practice.dto.SaleResponse;
import com.example.practice.exception.BadRequestException;
import com.example.practice.exception.InsufficientStockException;
import com.example.practice.security.AuthUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SalesServiceTest {

    @Mock private SaleRepo saleRepo;
    @Mock private ProductRepo productRepo;
    @Mock private SaleItemRepo itemRepo;
    @Mock private PaymentRepo paymentRepo;
    @Mock private PaymentSettingsService paymentSettingsService;
    @Mock private AuthUtil authUtil;
    @Mock private PlatformTransactionManager transactionManager;

    @InjectMocks
    private SalesService salesService;

    private void stubTransaction() {
        when(transactionManager.getTransaction(any())).thenReturn(new SimpleTransactionStatus());
    }

    @Test
    void rejectsUnknownSortField() {
        User user = new User();
        when(authUtil.getCurrentUser()).thenReturn(user);

        assertThatThrownBy(() -> salesService.fetchsales(0, 5, "owner"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid sortBy value");
    }

    @Test
    void rejectsDateRangeInWrongOrder() {
        User user = new User();
        when(authUtil.getCurrentUser()).thenReturn(user);

        assertThatThrownBy(() -> salesService.SalesBetweenDate(
                LocalDate.now(),
                LocalDate.now().minusDays(1),
                0,
                5,
                "saleDate"
        )).isInstanceOf(BadRequestException.class)
                .hasMessage("Start date cannot be after end date");
    }

    @Test
    void initiateSaleAggregatesDuplicateItemsAndReservesStock() {
        stubTransaction();
        User user = new User();
        user.setEmail("anuj@example.com");
        when(authUtil.getCurrentUser()).thenReturn(user);
        when(saleRepo.findByOwnerAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());

        Product product = product(11, "Keyboard", 5, "10.50");
        when(productRepo.findWithLockByProductIdAndOwnerAndIsDeleteTrue(11, user))
                .thenReturn(Optional.of(product));
        when(saleRepo.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        InitiateSaleRequest request = new InitiateSaleRequest();
        request.setPaymentMethod(PaymentMethod.CASH);
        request.setItems(List.of(item(11, 2), item(11, 1)));

        SaleResponse response = salesService.initiateSale(request, "key-1");

        assertThat(response.getStatus()).isEqualTo(SaleStatus.PENDING);
        assertThat(product.getAvailableStock()).isEqualTo(2);
        assertThat(product.getReservedStock()).isEqualTo(3);
        assertThat(response.getItems()).hasSize(1);
        assertThat(response.getItems().get(0).getAmount()).isEqualByComparingTo("31.50");
        assertThat(response.getTotalAmount()).isEqualByComparingTo("31.50");
    }

    @Test
    void initiateSaleRejectsCombinedDuplicateQuantityWithStructuredConflict() {
        stubTransaction();
        User user = new User();
        user.setEmail("anuj@example.com");
        when(authUtil.getCurrentUser()).thenReturn(user);
        when(saleRepo.findByOwnerAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());

        Product product = product(9, "Mouse", 2, "20.00");
        when(productRepo.findWithLockByProductIdAndOwnerAndIsDeleteTrue(9, user))
                .thenReturn(Optional.of(product));

        InitiateSaleRequest request = new InitiateSaleRequest();
        request.setPaymentMethod(PaymentMethod.CASH);
        request.setItems(List.of(item(9, 1), item(9, 2)));

        assertThatThrownBy(() -> salesService.initiateSale(request, "key-2"))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Mouse");
    }

    @Test
    void initiateSaleLocksProductsInAscendingProductIdOrder() {
        stubTransaction();
        User user = new User();
        user.setEmail("anuj@example.com");
        when(authUtil.getCurrentUser()).thenReturn(user);
        when(saleRepo.findByOwnerAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());

        Product firstProduct = product(1, "Keyboard", 10, "10.00");
        Product thirdProduct = product(3, "Mouse", 10, "20.00");

        when(productRepo.findWithLockByProductIdAndOwnerAndIsDeleteTrue(1, user))
                .thenReturn(Optional.of(firstProduct));
        when(productRepo.findWithLockByProductIdAndOwnerAndIsDeleteTrue(3, user))
                .thenReturn(Optional.of(thirdProduct));
        when(saleRepo.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        InitiateSaleRequest request = new InitiateSaleRequest();
        request.setPaymentMethod(PaymentMethod.CASH);
        request.setItems(List.of(item(3, 1), item(1, 1)));

        salesService.initiateSale(request, "key-3");

        InOrder inOrder = inOrder(productRepo);
        inOrder.verify(productRepo).findWithLockByProductIdAndOwnerAndIsDeleteTrue(1, user);
        inOrder.verify(productRepo).findWithLockByProductIdAndOwnerAndIsDeleteTrue(3, user);
    }

    private SaleItemRequest item(int productId, int quantity) {
        SaleItemRequest item = new SaleItemRequest();
        item.setProductId(productId);
        item.setQuantity(quantity);
        return item;
    }

    private Product product(int productId, String name, int availableStock, String price) {
        Product product = new Product();
        ReflectionTestUtils.setField(product, "productId", productId);
        product.setName(name);
        product.setAvailableStock(availableStock);
        product.setReservedStock(0);
        product.setPrice(new BigDecimal(price));
        return product;
    }
}
