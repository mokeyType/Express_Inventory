package com.example.practice.Controller;

import com.example.practice.dto.PaymentSettingsRequest;
import com.example.practice.dto.PaymentSettingsResponse;
import com.example.practice.service.PaymentSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payment-settings")
@Tag(name = "Payment Settings", description = "Configure shopkeeper UPI payment details")
public class PaymentSettingsController {

    private final PaymentSettingsService service;

    public PaymentSettingsController(PaymentSettingsService service) {
        this.service = service;
    }

    @Operation(summary = "Get current shopkeeper payment settings")
    @ApiResponse(responseCode = "200", description = "Payment settings returned")
    @GetMapping
    public ResponseEntity<PaymentSettingsResponse> getSettings() {
        return ResponseEntity.ok(service.getSettings());
    }

    @Operation(summary = "Update shopkeeper UPI payment settings")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Payment settings updated"),
            @ApiResponse(responseCode = "400", description = "Invalid UPI configuration")
    })
    @PutMapping
    public ResponseEntity<PaymentSettingsResponse> updateSettings(
            @Valid @RequestBody PaymentSettingsRequest request) {
        return ResponseEntity.ok(service.updateSettings(request));
    }
}
