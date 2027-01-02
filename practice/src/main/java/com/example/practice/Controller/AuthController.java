package com.example.practice.Controller;

import com.example.practice.Entity.User;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.ChangePasswordRequest;
import com.example.practice.dto.LoginRequest;
import com.example.practice.dto.LoginResponse;
import com.example.practice.dto.OtpSendResponse;
import com.example.practice.dto.OtpVerifyRequest;
import com.example.practice.dto.OtpVerifyResponse;
import com.example.practice.dto.RegisterOtpSendRequest;
import com.example.practice.dto.RegisterOtpVerifyRequest;
import com.example.practice.dto.RegisterRequest;
import com.example.practice.dto.SecurityStatusResponse;
import com.example.practice.dto.SetPasswordRequest;
import com.example.practice.security.RegistrationSessionCookieService;
import com.example.practice.security.SessionTokenUtil;
import com.example.practice.security.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentication", description = "Register, login, session, OTP verification, and password management")
public class AuthController {

    private final UserService service;
    private final UserRepo userRepo;
    private final RegistrationSessionCookieService registrationSessionCookieService;

    public AuthController(
            UserService service,
            UserRepo userRepo,
            RegistrationSessionCookieService registrationSessionCookieService
    ) {
        this.service = service;
        this.userRepo = userRepo;
        this.registrationSessionCookieService = registrationSessionCookieService;
    }

    @Operation(summary = "Send a 6-digit email OTP to verify email ownership before registration")
    @PostMapping("/register/otp/send")
    public ResponseEntity<OtpSendResponse> sendRegistrationOtp(
            @Valid @RequestBody RegisterOtpSendRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        String sessionHash = registrationSessionCookieService.getOrCreateSessionHash(httpRequest, response);
        return ResponseEntity.ok(service.sendRegistrationOtp(request, sessionHash));
    }

    @Operation(summary = "Verify registration OTP and receive a single-use verification token")
    @PostMapping("/register/otp/verify")
    public ResponseEntity<OtpVerifyResponse> verifyRegistrationOtp(
            @Valid @RequestBody RegisterOtpVerifyRequest request,
            HttpServletRequest httpRequest) {
        String sessionHash = registrationSessionCookieService.extractSessionHash(httpRequest);
        return ResponseEntity.ok(service.verifyRegistrationOtp(request, sessionHash));
    }

    @Operation(summary = "Register new user with verified email OTP token and password")
    @PostMapping("/register")
    public ResponseEntity<LoginResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        String sessionHash = registrationSessionCookieService.extractSessionHash(httpRequest);
        return ResponseEntity.status(201).body(service.register(request, sessionHash, response));
    }

    @Operation(summary = "Login with email and password")
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {
        return ResponseEntity.ok(service.verify(request, response));
    }

    @Operation(summary = "Get current authenticated user's security configuration")
    @GetMapping("/security")
    public ResponseEntity<SecurityStatusResponse> getSecurityStatus() {
        return ResponseEntity.ok(service.getSecurityStatus());
    }

    @Operation(summary = "Send a 6-digit email OTP to verify password creation or update")
    @PostMapping("/password/otp/send")
    public ResponseEntity<OtpSendResponse> sendPasswordOtp(HttpServletRequest request) {
        String sessionHash = SessionTokenUtil.extractSessionHash(request);
        return ResponseEntity.ok(service.sendPasswordOtp(sessionHash));
    }

    @Operation(summary = "Verify the 6-digit email OTP and receive a single-use verification token")
    @PostMapping("/password/otp/verify")
    public ResponseEntity<OtpVerifyResponse> verifyPasswordOtp(
            @Valid @RequestBody OtpVerifyRequest request,
            HttpServletRequest httpRequest) {
        String sessionHash = SessionTokenUtil.extractSessionHash(httpRequest);
        return ResponseEntity.ok(service.verifyPasswordOtp(request, sessionHash));
    }

    @Operation(summary = "Create a password using a verified single-use email OTP token")
    @PostMapping("/set-password")
    public ResponseEntity<SecurityStatusResponse> setPassword(
            @Valid @RequestBody SetPasswordRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        String sessionHash = SessionTokenUtil.extractSessionHash(httpRequest);
        return ResponseEntity.ok(service.setPassword(request, sessionHash, response));
    }

    @Operation(summary = "Update password using a verified single-use email OTP token")
    @PutMapping("/change-password")
    public ResponseEntity<SecurityStatusResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        String sessionHash = SessionTokenUtil.extractSessionHash(httpRequest);
        return ResponseEntity.ok(service.changePassword(request, sessionHash, response));
    }

    @Operation(summary = "Logout")
    @PostMapping("/logout")
    public ResponseEntity<String> logout(HttpServletResponse response) {
        service.logout(response);
        return ResponseEntity.ok("Logged out successfully");
    }

    @Operation(summary = "Get current authenticated user")
    @GetMapping("/me")
    public ResponseEntity<LoginResponse> currentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof User principal)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Optional<User> fresh = userRepo.findById(principal.getId());
        if (fresh.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        User user = fresh.get();
        return ResponseEntity.ok(new LoginResponse(
                user.getName(),
                user.getEmail(),
                user.getId(),
                user.getAuthProvider().name(),
                user.isShowDemoOnLogin()
        ));
    }

    @Operation(summary = "Logout")
    @GetMapping("/logout")
    public ResponseEntity<String> logoutWithGet(HttpServletResponse response) {
        service.logout(response);
        return ResponseEntity.ok("Logged out successfully");
    }

    @GetMapping("/google")
    public void googleLogin(HttpServletResponse response) throws IOException {
        response.sendRedirect("/oauth2/authorization/google");
    }
}
