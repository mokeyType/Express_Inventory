package com.example.practice.Controller;

import com.example.practice.Entity.SaleStatus;
import com.example.practice.dto.ConfirmSaleRequest;
import com.example.practice.dto.InitiateSaleRequest;
import com.example.practice.dto.PendingSaleSummaryResponse;
import com.example.practice.dto.SaleItemResponse;
import com.example.practice.dto.SaleResponse;
import com.example.practice.dto.SwitchPaymentMethodRequest;
import com.example.practice.exception.ErrorResponse;
import com.example.practice.service.SalesService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@Validated
@RestController
@RequestMapping("/sales")
@Tag(name = "Sales", description = "Stock reservation, Cash/UPI payment lifecycle, pending recovery, and sales history")
public class SaleController {

    private final SalesService service;

    public SaleController(SalesService service) {
        this.service = service;
    }

    @Operation(summary = "Initiate a pending sale and reserve product stock")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Sale initiated and stock reserved"),
            @ApiResponse(responseCode = "400", description = "Invalid input, missing Idempotency-Key, or UPI disabled"),
            @ApiResponse(responseCode = "409", description = "Insufficient stock (with conflicts[]) or idempotency payload mismatch")
    })
    @PostMapping("/initiate")
    public ResponseEntity<SaleResponse> initiateSale(
            @Valid @RequestBody InitiateSaleRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.initiateSale(request, idempotencyKey));
    }

    @Operation(summary = "Manually confirm payment received and complete a pending sale")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sale completed and payment recorded"),
            @ApiResponse(responseCode = "400", description = "Invalid confirmation request"),
            @ApiResponse(responseCode = "404", description = "Sale not found"),
            @ApiResponse(responseCode = "409", description = "Sale cancelled or duplicate transaction reference")
    })
    @PostMapping("/{id}/confirm")
    public ResponseEntity<SaleResponse> confirmSale(
            @PathVariable @Min(1) int id,
            @Valid @RequestBody ConfirmSaleRequest request) {
        return ResponseEntity.ok(service.confirmSale(id, request));
    }

    @Operation(summary = "Manually cancel a pending sale and restore reserved stock")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sale cancelled and reserved stock restored"),
            @ApiResponse(responseCode = "404", description = "Sale not found"),
            @ApiResponse(responseCode = "409", description = "Completed sales cannot be cancelled")
    })
    @PostMapping("/{id}/cancel")
    public ResponseEntity<SaleResponse> cancelSale(
            @PathVariable @Min(1) int id) {
        return ResponseEntity.ok(service.cancelSale(id));
    }

    @Operation(summary = "Switch payment method between Cash and UPI on a pending sale")
    @PatchMapping("/{id}/payment-method")
    public ResponseEntity<SaleResponse> switchPaymentMethod(
            @PathVariable @Min(1) int id,
            @Valid @RequestBody SwitchPaymentMethodRequest request) {
        return ResponseEntity.ok(service.switchPaymentMethod(id, request));
    }

    @Operation(summary = "Retired direct sale creation endpoint (use /sales/initiate and /sales/{id}/confirm)")
    @PostMapping("/create")
    public ResponseEntity<ErrorResponse> retiredDirectCreate() {
        return ResponseEntity.status(HttpStatus.GONE)
                .body(new ErrorResponse(
                        410,
                        "Direct sale creation has been retired. Use POST /sales/initiate followed by POST /sales/{id}/confirm."
                ));
    }

    @Operation(summary = "Get paginated pending sales ordered oldest first")
    @GetMapping("/pending")
    public ResponseEntity<Page<SaleResponse>> getPendingSales(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) int size) {
        return ResponseEntity.ok(service.getPendingSales(page, size));
    }

    @Operation(summary = "Get live summary of pending sales for dashboard alerts")
    @GetMapping("/pending/summary")
    public ResponseEntity<PendingSaleSummaryResponse> getPendingSummary() {
        return ResponseEntity.ok(service.getPendingSummary());
    }

    @Operation(summary = "List sales filtered by status (defaults to COMPLETED)")
    @GetMapping
    public ResponseEntity<Page<SaleResponse>> getSales(
            @RequestParam(defaultValue = "COMPLETED") SaleStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) int size,
            @RequestParam(defaultValue = "saleId") @NotBlank String sortBy) {
        return ResponseEntity.ok(service.getSalesByStatus(status, page, size, sortBy));
    }

    @Operation(summary = "Get sale by ID (PENDING, COMPLETED, or CANCELLED)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sale found"),
            @ApiResponse(responseCode = "404", description = "Sale not found")
    })
    @GetMapping("/{id}")
    public ResponseEntity<SaleResponse> getSaleById(
            @PathVariable
            @Min(value = 1, message = "Sale ID must be greater than 0") int id) {
        return ResponseEntity.ok(service.byId(id));
    }

    @Operation(summary = "Get completed sales with pagination")
    @ApiResponse(responseCode = "200", description = "Sales fetched successfully")
    @GetMapping("/paginated")
    public ResponseEntity<Page<SaleResponse>> getPaginatedSales(
            @RequestParam(defaultValue = "0")
            @Min(value = 0, message = "Page cannot be negative") int page,
            @RequestParam(defaultValue = "5")
            @Min(value = 1, message = "Size must be at least 1") int size,
            @RequestParam(defaultValue = "saleId")
            @NotBlank(message = "SortBy cannot be blank") String sortBy) {
        return ResponseEntity.ok(service.fetchsales(page, size, sortBy));
    }

    @Operation(summary = "Get completed sales by specific date")
    @ApiResponse(responseCode = "200", description = "Sales fetched by date")
    @GetMapping("/date")
    public ResponseEntity<List<SaleResponse>> salesOfParticularDate(
            @RequestParam LocalDate date) {
        return ResponseEntity.ok(service.salesOfParticularDate(date));
    }

    @Operation(summary = "Get completed sales between two dates with pagination")
    @ApiResponse(responseCode = "200", description = "Sales fetched between dates")
    @GetMapping("/between")
    public ResponseEntity<Page<SaleResponse>> salesBetweenDates(
            @RequestParam LocalDate date1,
            @RequestParam LocalDate date2,
            @RequestParam(defaultValue = "0")
            @Min(value = 0, message = "Page cannot be negative") int page,
            @RequestParam(defaultValue = "3")
            @Min(value = 1, message = "Size must be at least 1") int size,
            @RequestParam(defaultValue = "saleId")
            @NotBlank(message = "SortBy cannot be blank") String sortBy) {
        return ResponseEntity.ok(
                service.SalesBetweenDate(date1, date2, page, size, sortBy));
    }

    @Operation(summary = "Get all completed sale items containing a specific product")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sales fetched by product"),
            @ApiResponse(responseCode = "404", description = "Product not found")
    })
    @GetMapping("/product/{id}")
    public ResponseEntity<List<SaleItemResponse>> salesOfParticularProduct(
            @PathVariable
            @Min(value = 1, message = "Product ID must be greater than 0") int id) {
        return ResponseEntity.ok(service.salesOfParticularProduct(id));
    }
}
