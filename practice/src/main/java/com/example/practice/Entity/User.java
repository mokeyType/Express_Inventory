package com.example.practice.Entity;

import jakarta.persistence.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Entity
@Table(
        name = "users",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_users_google_id",
                columnNames = {"google_id"}
        )
)
public class User implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = true)
    private String password;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AuthProvider authProvider;

    @Column(name = "google_id", length = 128, unique = true)
    private String googleId;

    @Column(name = "token_version", nullable = false, columnDefinition = "int default 0")
    private Integer tokenVersion = 0;

    @Column(name = "last_google_auth_at")
    private LocalDateTime lastGoogleAuthAt;

    @Column(name = "show_demo_on_login", nullable = false, columnDefinition = "boolean default true")
    private Boolean showDemoOnLogin = true;

    public enum Role {
        USER
    }

    public enum AuthProvider {
        LOCAL, GOOGLE
    }

    public User() {}

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return true; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return true; }

    public int getId() { return id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public AuthProvider getAuthProvider() { return authProvider; }
    public void setAuthProvider(AuthProvider authProvider) { this.authProvider = authProvider; }

    public String getGoogleId() { return googleId; }
    public void setGoogleId(String googleId) { this.googleId = googleId; }

    public Integer getTokenVersion() { return tokenVersion == null ? 0 : tokenVersion; }
    public void setTokenVersion(Integer tokenVersion) { this.tokenVersion = tokenVersion == null ? 0 : tokenVersion; }

    public LocalDateTime getLastGoogleAuthAt() { return lastGoogleAuthAt; }
    public void setLastGoogleAuthAt(LocalDateTime lastGoogleAuthAt) { this.lastGoogleAuthAt = lastGoogleAuthAt; }

    public boolean isShowDemoOnLogin() { return showDemoOnLogin == null || showDemoOnLogin; }
    public void setShowDemoOnLogin(Boolean showDemoOnLogin) {
        this.showDemoOnLogin = showDemoOnLogin == null ? true : showDemoOnLogin;
    }

    public boolean hasPasswordConfigured() {
        return password != null && !password.isBlank();
    }

    public boolean hasGoogleLinked() {
        return googleId != null && !googleId.isBlank();
    }
}
