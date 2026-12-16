package com.zorevi.user.entity;

import java.time.Instant;
import java.util.HashSet;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.zorevi.common.util.PublicIdGenerator;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

@Entity
@Table(name = "app_users")
public class UserEntity implements UserDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(nullable = false, unique = true, length = 320)
    private String email;

    // Nullable during additive schema rollout; Flyway backfills old rows before enforcing NOT NULL.
    @Column(unique = true, length = 40)
    private String username;

    @Column(name = "customer_code", length = 64)
    private String customerCode;

    @Column(name = "personal_stylist_code", length = 64)
    private String designerCode;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "terms_accepted_at")
    private Instant termsAcceptedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "app_user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "role", nullable = false, length = 32)
    @Enumerated(EnumType.STRING)
    private Set<UserRole> roles = new HashSet<>();

    protected UserEntity() {
    }

    public UserEntity(String fullName, String email, String passwordHash, Instant now) {
        this(fullName, email, defaultUsername(email, UserRole.CUSTOMER), passwordHash, now, UserRole.CUSTOMER);
    }

    public UserEntity(String fullName, String email, String passwordHash, Instant now, UserRole initialRole) {
        this(fullName, email, defaultUsername(email, initialRole), passwordHash, now, initialRole);
    }

    public UserEntity(String fullName, String email, String username, String passwordHash, Instant now, UserRole initialRole) {
        this(fullName, email, username, passwordHash, now, initialRole, now);
    }

    private UserEntity(String fullName, String email, String username, String passwordHash, Instant now,
            UserRole initialRole, Instant termsAcceptedAt) {
        this.fullName = fullName;
        this.email = email;
        this.username = username;
        this.passwordHash = passwordHash;
        this.termsAcceptedAt = termsAcceptedAt;
        this.createdAt = now;
        this.updatedAt = now;
        this.roles.add(initialRole.canonical());
        if (initialRole == UserRole.CUSTOMER) this.customerCode = newPublicCode("ZCU");
        if (UserRole.isPersonalStylist(initialRole)) this.designerCode = newPublicCode("ZFD");
    }

    public static UserEntity googleCustomer(String fullName, String email, String username, String passwordHash,
            Instant now) {
        return new UserEntity(fullName, email, username, passwordHash, now, UserRole.CUSTOMER, null);
    }

    public UUID getId() { return id; }
    public String getAccountUsername() { return username; }
    public String getCustomerCode() { return customerCode; }
    public String getDesignerCode() { return designerCode; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public boolean isEmailVerified() { return emailVerified; }
    public boolean hasAcceptedTerms() { return termsAcceptedAt != null; }
    public Set<UserRole> getRoles() {
        return roles.stream().map(UserRole::canonical).collect(java.util.stream.Collectors.toUnmodifiableSet());
    }

    public boolean hasExclusiveRole(UserRole role) {
        return role != null && roles.size() == 1 && hasRole(role);
    }

    public boolean hasRole(UserRole role) {
        if (UserRole.isPersonalStylist(role)) {
            return roles.contains(UserRole.PERSONAL_STYLIST) || roles.contains(UserRole.DESIGNER);
        }
        if (UserRole.isPersonalStylistApplicant(role)) {
            return roles.contains(UserRole.PERSONAL_STYLIST_APPLICANT) || roles.contains(UserRole.DESIGNER_APPLICANT);
        }
        return roles.contains(role);
    }

    public Optional<UserRole> exclusiveRole() {
        if (roles.size() != 1) return Optional.empty();
        return Optional.of(roles.iterator().next().canonical());
    }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getLastLoginAt() { return lastLoginAt; }

    public void verifyEmail(Instant now) {
        this.emailVerified = true;
        this.updatedAt = now;
    }

    public void recordLogin(Instant now) {
        this.lastLoginAt = now;
        this.updatedAt = now;
    }

    public void changePasswordHash(String passwordHash, Instant now) {
        this.passwordHash = passwordHash;
        this.updatedAt = now;
    }

    public void addRole(UserRole role, Instant now) {
        role = role.canonical();
        this.roles.add(role);
        if (role == UserRole.CUSTOMER && customerCode == null) customerCode = newPublicCode("ZCU");
        if (UserRole.isPersonalStylist(role) && designerCode == null) designerCode = newPublicCode("ZFD");
        this.updatedAt = now;
    }

    /** Replaces every role row with one role. Callers must run this inside a transaction. */
    public void replaceWithRole(UserRole role, Instant now) {
        if (role == null) throw new IllegalArgumentException("A role is required.");
        role = role.canonical();
        this.roles.clear();
        this.roles.add(role);
        if (role == UserRole.CUSTOMER && customerCode == null) customerCode = newPublicCode("ZCU");
        if (UserRole.isPersonalStylist(role) && designerCode == null) designerCode = newPublicCode("ZFD");
        this.updatedAt = now;
    }

    public void changeUsername(String username, Instant now) {
        this.username = username;
        this.updatedAt = now;
    }

    public void changeFullName(String fullName, Instant now) {
        this.fullName = fullName;
        this.updatedAt = now;
    }

    public void setEnabled(boolean enabled, Instant now) {
        this.enabled = enabled;
        this.updatedAt = now;
    }

    public void ensurePublicIdentifiers(Instant now) {
        if (roles.contains(UserRole.CUSTOMER) && customerCode == null) customerCode = newPublicCode("ZCU");
        if (hasRole(UserRole.PERSONAL_STYLIST) && designerCode == null) designerCode = newPublicCode("ZFD");
        this.updatedAt = now;
    }

    public void assignCustomerCode(String customerCode, Instant now) {
        this.customerCode = customerCode;
        this.updatedAt = now;
    }

    public void assignDesignerCode(String designerCode, Instant now) {
        this.designerCode = designerCode;
        this.updatedAt = now;
    }

    public void removeRole(UserRole role, Instant now) {
        if (UserRole.isPersonalStylist(role)) {
            this.roles.remove(UserRole.PERSONAL_STYLIST);
            this.roles.remove(UserRole.DESIGNER);
        } else if (UserRole.isPersonalStylistApplicant(role)) {
            this.roles.remove(UserRole.PERSONAL_STYLIST_APPLICANT);
            this.roles.remove(UserRole.DESIGNER_APPLICANT);
        } else {
            this.roles.remove(role);
        }
        this.updatedAt = now;
    }

    @Override public String getUsername() { return username; }
    @Override public String getPassword() { return passwordHash; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return enabled; }
    @Override public Set<GrantedAuthority> getAuthorities() {
        Set<GrantedAuthority> authorities = new HashSet<>();
        for (UserRole role : roles) authorities.add(new SimpleGrantedAuthority("ROLE_" + role.canonical().name()));
        return authorities;
    }

    private static String newPublicCode(String prefix) {
        return PublicIdGenerator.generateCode(prefix);
    }

    private static String defaultUsername(String email, UserRole role) {
        if (role == UserRole.ADMIN) return "admin";
        String localPart = email == null ? "" : email.split("@", 2)[0];
        String base = localPart.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]", "");
        if (base.isBlank()) base = "user";
        base = base.substring(0, Math.min(5, base.length()));
        if (base.equals("admin")) base = "useradmin";
        return base;
    }
}
