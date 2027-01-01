package com.example.practice.Controller;

import com.example.practice.Entity.User;
import com.example.practice.Repo.UserRepo;
import com.example.practice.dto.ChangePasswordRequest;
import com.example.practice.dto.LoginRequest;
import com.example.practice.dto.LoginResponse;
import com.example.practice.dto.RegisterRequest;
import com.example.practice.dto.SecurityStatusResponse;
import com.example.practice.dto.SetPasswordRequest;
import com.example.practice.security.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Authentication", description = "Register, login, session, and password management")
public class AuthController {

    private final UserService service;
    private final UserRepo userRepo;

    public AuthController(UserService service, UserRepo userRepo) {
        this.service = service;
        this.userRepo = userRepo;
    }

    @Operation(summary = "Register new user with email and password")
    @PostMapping("/register")
    public ResponseEntity<LoginResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response) {
        return ResponseEntity.status(201).body(service.register(request, response));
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

    @Operation(summary = "Create a password for an authenticated account that has no password yet")
    @PostMapping("/set-password")
    public ResponseEntity<SecurityStatusResponse> setPassword(
            @Valid @RequestBody SetPasswordRequest request,
            HttpServletResponse response) {
        return ResponseEntity.ok(service.setPassword(request, response));
    }

    @Operation(summary = "Update password for an authenticated account with an existing password")
    @PutMapping("/change-password")
    public ResponseEntity<SecurityStatusResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletResponse response) {
        return ResponseEntity.ok(service.changePassword(request, response));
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
                user.getAuthProvider().name()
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
