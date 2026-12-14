package com.zorevi.auth.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import com.zorevi.auth.entity.ExternalIdentityEntity;
import com.zorevi.auth.repository.ExternalIdentityRepository;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.customer.entity.CustomerProfileEntity;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.user.service.UserAccountService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class GoogleIdentityService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final ExternalIdentityRepository identities;
    private final UserRepository users;
    private final CustomerProfileRepository customerProfiles;
    private final PasswordEncoder passwordEncoder;
    private final UserAccountService accounts;

    public GoogleIdentityService(ExternalIdentityRepository identities, UserRepository users,
            CustomerProfileRepository customerProfiles, PasswordEncoder passwordEncoder, UserAccountService accounts) {
        this.identities = identities; this.users = users; this.customerProfiles = customerProfiles;
        this.passwordEncoder = passwordEncoder; this.accounts = accounts;
    }

    @Transactional(transactionManager = "transactionManager")
    public UserEntity resolve(String subject, String emailValue, String nameValue, boolean emailVerified,
                              String requestedRole) {
        if (subject == null || subject.isBlank() || !emailVerified) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Google must provide a verified email address.");
        }
        UserRole role;
        try { role = UserRole.valueOf(requestedRole.toUpperCase(Locale.ROOT)); }
        catch (Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown account role."); }
        String email = UserAccountService.normalizeEmail(emailValue);
        if (email.isBlank()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Google did not provide an email address.");
        Instant now = Instant.now();
        UserEntity user = identities.findByProviderAndProviderSubject("google", subject)
                .flatMap(identity -> users.findById(identity.getUserId())).orElse(null);
        boolean shouldLinkIdentity = false;
        if (user == null) {
            user = users.findByEmail(email).orElse(null);
            if (user != null) {
                boolean allowAutoLink = user.isEmailVerified()
                        && (role == UserRole.CUSTOMER || role == UserRole.DESIGNER)
                        && user.hasExclusiveRole(role);
                if (!allowAutoLink) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "This email is already registered. Sign in with your existing account.");
                }
                if (!user.isEnabled()) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account is currently disabled.");
                }
                if (role == UserRole.CUSTOMER && customerProfiles.findById(user.getId()).isEmpty()) {
                    customerProfiles.save(new CustomerProfileEntity(user.getId(), now));
                }
                shouldLinkIdentity = true;
            } else {
                if (role != UserRole.CUSTOMER) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                            "Create and verify an account, then link your application before using Google for this role.");
                }
                String name = nameValue == null || nameValue.isBlank() ? email : nameValue.trim();
                String username = accounts.uniqueUsername(email, null, UserRole.CUSTOMER);
                UserEntity newGoogleUser = UserEntity.googleCustomer(name, email, username,
                        passwordEncoder.encode(randomUnusablePassword()), now);
                newGoogleUser.assignCustomerCode(
                        PublicIdGenerator.generateUniqueCode("ZCU", users::existsByCustomerCode), now);
                user = users.saveAndFlush(newGoogleUser);
                user.verifyEmail(now);
                customerProfiles.save(new CustomerProfileEntity(user.getId(), now));
                shouldLinkIdentity = true;
            }
        }
        if (shouldLinkIdentity) {
            identities.save(new ExternalIdentityEntity(user.getId(), "google", subject, email, now));
        }
        if (!user.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account is currently disabled.");
        }
        if (!user.isEmailVerified()) user.verifyEmail(now);
        if (!user.hasExclusiveRole(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This Google account is not approved for the selected sign-in role.");
        }
        user.recordLogin(now);
        return accounts.saveGoogleLogin(user);
    }

    private String randomUnusablePassword() {
        byte[] bytes = new byte[48]; RANDOM.nextBytes(bytes);
        return UUID.nameUUIDFromBytes(bytes).toString() + UUID.randomUUID();
    }
}
