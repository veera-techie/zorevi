package com.zorevi.user.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import com.zorevi.auth.dto.AccountDtos.RegisterRequest;
import com.zorevi.auth.service.AccountEmailService;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.customer.entity.CustomerProfileEntity;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.user.entity.AuthChallengeEntity;
import com.zorevi.user.entity.AuthChallengeEntity.Purpose;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.AuthChallengeRepository;
import com.zorevi.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserAccountService implements UserDetailsService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final UserRepository users;
    private final CustomerProfileRepository customerProfiles;
    private final AuthChallengeRepository challenges;
    private final PasswordEncoder passwordEncoder;
    private final AccountEmailService emailSender;

    public UserAccountService(UserRepository users, CustomerProfileRepository customerProfiles, AuthChallengeRepository challenges,
                              PasswordEncoder passwordEncoder, AccountEmailService emailSender) {
        this.users = users;
        this.customerProfiles = customerProfiles;
        this.challenges = challenges;
        this.passwordEncoder = passwordEncoder;
        this.emailSender = emailSender;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        String identifier = normalizeEmail(username);
        return users.findByUsername(identifier).or(() -> users.findByEmail(identifier))
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password."));
    }

    @Transactional(transactionManager = "transactionManager")
    public UserEntity register(RegisterRequest request) {
        if (!request.termsAccepted()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Accept the terms to create an account.");
        validatePassword(request.password());
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        String username = uniqueUsername(email, request.username(), UserRole.CUSTOMER);
        Instant now = Instant.now();
        UserEntity newUser = new UserEntity(request.fullName().trim(), email, username,
                passwordEncoder.encode(request.password()), now, UserRole.CUSTOMER);
        newUser.assignCustomerCode(PublicIdGenerator.generateUniqueCode("ZCU", users::existsByCustomerCode), now);
        UserEntity user = users.saveAndFlush(newUser);
        customerProfiles.save(new CustomerProfileEntity(user.getId(), now));
        sendChallenge(user, Purpose.EMAIL_VERIFICATION);
        return user;
    }

    @Transactional(transactionManager = "transactionManager")
    public UserEntity registerDesignerApplicant(String fullName, String emailValue, String password, boolean termsAccepted) {
        if (!termsAccepted) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Accept the terms to create an account.");
        validatePassword(password);
        String email = normalizeEmail(emailValue);
        if (users.existsByEmail(email)) throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        String username = uniqueUsername(email, null, UserRole.PERSONAL_STYLIST_APPLICANT);
        Instant now = Instant.now();
        UserEntity user = users.saveAndFlush(new UserEntity(fullName.trim(), email, username,
                passwordEncoder.encode(password), now, UserRole.PERSONAL_STYLIST_APPLICANT));
        sendChallenge(user, Purpose.EMAIL_VERIFICATION);
        return user;
    }

    @Transactional(transactionManager = "transactionManager", noRollbackFor = ResponseStatusException.class)
    public UserEntity verifyEmail(String email, String code) {
        UserEntity user = findUser(email);
        if (user.isEmailVerified()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email is already verified.");
        consumeChallenge(user, Purpose.EMAIL_VERIFICATION, code);
        user.verifyEmail(Instant.now());
        return users.save(user);
    }

    @Transactional(transactionManager = "transactionManager")
    public void resendVerification(String email) {
        users.findByEmail(normalizeEmail(email)).filter(user -> !user.isEmailVerified())
                .ifPresent(user -> sendChallenge(user, Purpose.EMAIL_VERIFICATION));
    }

    @Transactional(transactionManager = "transactionManager")
    public void requestPasswordReset(String email) {
        users.findByEmail(normalizeEmail(email)).filter(UserEntity::isEnabled)
                .ifPresent(user -> sendChallenge(user, Purpose.PASSWORD_RESET));
    }

    @Transactional(transactionManager = "transactionManager", noRollbackFor = ResponseStatusException.class)
    public void resetPassword(String email, String code, String newPassword) {
        validatePassword(newPassword);
        UserEntity user = findUser(email);
        consumeChallenge(user, Purpose.PASSWORD_RESET, code);
        user.changePasswordHash(passwordEncoder.encode(newPassword), Instant.now());
        users.save(user);
    }

    public UserEntity requireUser(String email) { return findUser(email); }

    @Transactional(transactionManager = "transactionManager")
    public UserEntity recordLogin(String email) {
        UserEntity user = findUser(email);
        user.recordLogin(Instant.now());
        return users.save(user);
    }

    @Transactional(transactionManager = "transactionManager")
    public UserEntity saveGoogleLogin(UserEntity user) { return users.save(user); }

    @Transactional(transactionManager = "transactionManager")
    public void bootstrapAdmin(String emailValue, String nameValue, String rawPassword) {
        bootstrapAdmin(emailValue, nameValue, rawPassword, false);
    }

    @Transactional(transactionManager = "transactionManager")
    public void bootstrapAdmin(String emailValue, String nameValue, String rawPassword, boolean promoteExisting) {
        String email = normalizeEmail(emailValue);
        if (email.isBlank() || !isStrongPassword(rawPassword)) {
            throw new IllegalStateException("Admin bootstrap requires a password of 8-72 characters and no more than 72 UTF-8 bytes, with uppercase, lowercase, a number, and a special character.");
        }
        Instant now = Instant.now();
        UserEntity user = users.findByEmail(email).orElse(null);
        UserEntity usernameOwner = users.findByUsername("admin").orElse(null);
        if (usernameOwner != null && (user == null || !usernameOwner.getId().equals(user.getId()))) {
            throw new IllegalStateException("The username 'admin' is already assigned to another account.");
        }
        if (user == null) {
            user = new UserEntity(nameValue == null || nameValue.isBlank() ? "Zorevi Administrator" : nameValue.trim(),
                    email, "admin", passwordEncoder.encode(rawPassword), now, UserRole.ADMIN);
            user.verifyEmail(now);
            users.saveAndFlush(user);
            return;
        }
        if (user.getRoles().contains(UserRole.ADMIN)) {
            if (!user.hasExclusiveRole(UserRole.ADMIN)) user.replaceWithRole(UserRole.ADMIN, now);
            if (!user.getAccountUsername().equals("admin")) user.changeUsername("admin", now);
            users.save(user);
            return;
        }
        if (!promoteExisting) {
            throw new IllegalStateException("Existing account was not promoted. Promotion requires an explicit approved bootstrap action.");
        }
        if (!user.isEmailVerified() || !passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new IllegalStateException("Existing account was not promoted: verify its email and provide its current password for the controlled bootstrap.");
        }
        user.changeUsername("admin", now);
        user.replaceWithRole(UserRole.ADMIN, now);
        users.save(user);
    }

    public String uniqueUsername(String email, String requestedUsername, UserRole role) {
        boolean requested = requestedUsername != null && !requestedUsername.isBlank();
        String base;
        if (role == UserRole.ADMIN) {
            base = "admin";
        } else if (requested) {
            base = requestedUsername.trim().toLowerCase(Locale.ROOT);
            if (!base.matches("[a-z0-9._-]{3,40}")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Username must be 3–40 characters and use letters, numbers, dots, underscores, or hyphens.");
            }
            if (base.equals("admin")) throw new ResponseStatusException(HttpStatus.CONFLICT, "That username is reserved.");
            if (users.existsByUsername(base)) throw new ResponseStatusException(HttpStatus.CONFLICT, "That username is already taken.");
            return base;
        } else {
            String localPart = email == null ? "" : email.split("@", 2)[0];
            base = localPart.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]", "");
            if (base.isBlank()) base = "user";
            base = base.substring(0, Math.min(5, base.length()));
            if (base.equals("admin")) base = "useradmin";
        }
        String candidate = base;
        int suffix = 1;
        while (users.existsByUsername(candidate)) {
            String tail = Integer.toString(suffix++);
            candidate = base.substring(0, Math.min(base.length(), 40 - tail.length())) + tail;
        }
        return candidate;
    }

    @Transactional(transactionManager = "transactionManager")
    public void backfillAccountIdentifiers() {
        Instant now = Instant.now();
        for (UserEntity user : users.findAll(Sort.by(Sort.Direction.ASC, "createdAt", "id"))) {
            if (user.getAccountUsername() == null || user.getAccountUsername().isBlank()) {
                UserRole role = user.getRoles().contains(UserRole.ADMIN) ? UserRole.ADMIN : UserRole.CUSTOMER;
                user.changeUsername(uniqueUsername(user.getEmail(), null, role), now);
            }
            if (user.getRoles().contains(UserRole.CUSTOMER) && user.getCustomerCode() == null) {
                user.assignCustomerCode(PublicIdGenerator.generateUniqueCode("ZCU", users::existsByCustomerCode), now);
            }
            if (user.getRoles().contains(UserRole.PERSONAL_STYLIST) && user.getDesignerCode() == null) {
                user.assignDesignerCode(PublicIdGenerator.generateUniqueCode("ZFD", users::existsByDesignerCode), now);
            }
            user.ensurePublicIdentifiers(now);
            // Make each generated username visible to the next uniqueness check in this backfill.
            users.saveAndFlush(user);
        }
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static void validatePassword(String password) {
        if (!isStrongPassword(password)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password must be 8-72 characters and no more than 72 UTF-8 bytes, with uppercase, lowercase, a number, and a special character.");
        }
    }

    private static boolean isStrongPassword(String password) {
        if (password == null || password.length() < 8 || password.length() > 72
                || password.getBytes(StandardCharsets.UTF_8).length > 72) return false;
        boolean upper = false;
        boolean lower = false;
        boolean digit = false;
        boolean special = false;
        for (int i = 0; i < password.length(); i++) {
            char character = password.charAt(i);
            upper |= Character.isUpperCase(character);
            lower |= Character.isLowerCase(character);
            digit |= Character.isDigit(character);
            special |= !Character.isLetterOrDigit(character);
        }
        return upper && lower && digit && special;
    }

    private UserEntity findUser(String email) {
        return users.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "The request could not be completed."));
    }

    private void sendChallenge(UserEntity user, Purpose purpose) {
        challenges.findTop5ByUserIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(user.getId(), purpose)
                .stream().findFirst()
                .filter(previous -> previous.getCreatedAt().isAfter(Instant.now().minusSeconds(60)))
                .ifPresent(previous -> { throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Wait one minute before requesting another code."); });
        String code = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        Instant now = Instant.now();
        challenges.save(new AuthChallengeEntity(user.getId(), purpose, hash(code), now.plus(Duration.ofMinutes(10)), now));
        emailSender.sendCode(user.getEmail(), code, purpose == Purpose.EMAIL_VERIFICATION
                ? "Verify your Zorevi account" : "Reset your Zorevi password");
    }

    private void consumeChallenge(UserEntity user, Purpose purpose, String code) {
        Optional<AuthChallengeEntity> match = challenges
                .findTop5ByUserIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(user.getId(), purpose).stream()
                .filter(challenge -> challenge.getExpiresAt().isAfter(Instant.now()))
                .filter(challenge -> challenge.getAttempts() < 5)
                .filter(challenge -> MessageDigest.isEqual(challenge.getCodeHash().getBytes(StandardCharsets.US_ASCII),
                        hash(code).getBytes(StandardCharsets.US_ASCII)))
                .findFirst();
        if (match.isEmpty()) {
            challenges.findTop5ByUserIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(user.getId(), purpose)
                    .stream().findFirst().ifPresent(AuthChallengeEntity::recordFailedAttempt);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The code is invalid or expired.");
        }
        match.get().consume(Instant.now());
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Could not process account challenge.", exception);
        }
    }
}
