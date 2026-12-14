package com.zorevi.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.zorevi.auth.entity.ExternalIdentityEntity;
import com.zorevi.auth.repository.ExternalIdentityRepository;
import com.zorevi.customer.entity.CustomerProfileEntity;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.user.service.UserAccountService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class GoogleIdentityServiceTest {
    private ExternalIdentityRepository identities;
    private UserRepository users;
    private CustomerProfileRepository customerProfiles;
    private PasswordEncoder passwordEncoder;
    private UserAccountService accounts;
    private GoogleIdentityService service;

    @BeforeEach
    void setUp() {
        identities = mock(ExternalIdentityRepository.class);
        users = mock(UserRepository.class);
        customerProfiles = mock(CustomerProfileRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        accounts = mock(UserAccountService.class);
        service = new GoogleIdentityService(
                identities,
                users,
                customerProfiles,
                passwordEncoder,
                accounts);
    }

    @Test
    void verifiedCustomerWithExistingEmailLinksGoogleIdentityOnSignIn() {
        UserEntity existing = verifiedCustomer();
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.empty());
        when(users.findByEmail("person@example.com")).thenReturn(Optional.of(existing));
        when(customerProfiles.findById(existing.getId())).thenReturn(Optional.of(mock(CustomerProfileEntity.class)));
        when(accounts.saveGoogleLogin(existing)).thenReturn(existing);

        UserEntity result = service.resolve("google-subject", "person@example.com", "Person", true, "customer");

        assertSame(existing, result);
        verify(identities).save(any(ExternalIdentityEntity.class));
        verify(accounts).saveGoogleLogin(existing);
    }

    @Test
    void signupCreatesAndLinksGoogleCustomerWithoutRecordingTermsAcceptance() {
        UUID userId = UUID.randomUUID();
        UserEntity created = mock(UserEntity.class);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.empty());
        when(users.findByEmail("person@example.com")).thenReturn(Optional.empty());
        when(accounts.uniqueUsername("person@example.com", null, UserRole.CUSTOMER)).thenReturn("person");
        when(passwordEncoder.encode(any(String.class))).thenReturn("encoded-password");
        when(users.saveAndFlush(any(UserEntity.class))).thenReturn(created);
        when(created.getId()).thenReturn(userId);
        when(created.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));
        when(created.hasExclusiveRole(UserRole.CUSTOMER)).thenReturn(true);
        when(created.isEnabled()).thenReturn(true);
        when(created.isEmailVerified()).thenReturn(true);
        when(accounts.saveGoogleLogin(created)).thenReturn(created);

        UserEntity result = service.resolve("google-subject", "person@example.com", "Person", true, "customer");

        assertSame(created, result);
        ArgumentCaptor<UserEntity> newAccount = ArgumentCaptor.forClass(UserEntity.class);
        verify(users).saveAndFlush(newAccount.capture());
        assertFalse(newAccount.getValue().hasAcceptedTerms());
        assertEquals(Set.of(UserRole.CUSTOMER), newAccount.getValue().getRoles());
        verify(customerProfiles).save(any(CustomerProfileEntity.class));
        verify(identities).save(any(ExternalIdentityEntity.class));
        verify(created).verifyEmail(any(Instant.class));
    }

    @Test
    void signInLinksVerifiedPasswordAccountWithMatchingCaseInsensitiveEmail() {
        UserEntity existing = verifiedCustomer();
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.empty());
        when(users.findByEmail("person@example.com")).thenReturn(Optional.of(existing));
        when(customerProfiles.findById(existing.getId())).thenReturn(Optional.of(mock(CustomerProfileEntity.class)));
        when(accounts.saveGoogleLogin(existing)).thenReturn(existing);

        UserEntity result = service.resolve("google-subject", " Person@Example.com ", "Person", true, "customer");

        assertSame(existing, result);
        verify(identities).save(any(ExternalIdentityEntity.class));
        verify(accounts).saveGoogleLogin(existing);
    }

    @Test
    void adminAccountIsNotAutoLinkedByGoogleWithoutExistingIdentity() {
        Instant now = Instant.now();
        UserEntity admin = new UserEntity("Admin", "admin@zorevi.in", "admin", "password-hash", now, UserRole.ADMIN);
        admin.verifyEmail(now);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.empty());
        when(users.findByEmail("admin@zorevi.in")).thenReturn(Optional.of(admin));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.resolve("google-subject", "admin@zorevi.in", "Admin", true, "admin"));

        assertEquals("This email is already registered. Sign in with your existing account.", error.getReason());
        verify(identities, never()).save(any(ExternalIdentityEntity.class));
        verify(accounts, never()).saveGoogleLogin(admin);
    }

    @Test
    void unverifiedPasswordAccountShowsAlreadyRegisteredInsteadOfOtpPrompt() {
        Instant now = Instant.now();
        UserEntity existing = new UserEntity(
                "Person", "person@example.com", "person", "password-hash", now, UserRole.CUSTOMER);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.empty());
        when(users.findByEmail("person@example.com")).thenReturn(Optional.of(existing));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.resolve("google-subject", "person@example.com", "Person", true, "customer"));

        assertEquals("This email is already registered. Sign in with your existing account.", error.getReason());
        verify(identities, never()).save(any(ExternalIdentityEntity.class));
        verify(accounts, never()).saveGoogleLogin(existing);
    }

    @Test
    void signInSucceedsForAnAlreadyLinkedGoogleIdentity() {
        UUID userId = UUID.randomUUID();
        ExternalIdentityEntity identity = mock(ExternalIdentityEntity.class);
        UserEntity existing = verifiedCustomer();
        when(identity.getUserId()).thenReturn(userId);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.of(identity));
        when(users.findById(userId)).thenReturn(Optional.of(existing));
        when(accounts.saveGoogleLogin(existing)).thenReturn(existing);

        UserEntity result = service.resolve("google-subject", "person@example.com", "Person", true, "customer");

        assertSame(existing, result);
        verify(identities, never()).save(any(ExternalIdentityEntity.class));
    }

    @Test
    void verifiedGoogleIdentityCompletesLocalEmailVerificationWithoutOtp() {
        UUID userId = UUID.randomUUID();
        ExternalIdentityEntity identity = mock(ExternalIdentityEntity.class);
        Instant now = Instant.now();
        UserEntity existing = new UserEntity(
                "Person", "person@example.com", "person", "password-hash", now, UserRole.CUSTOMER);
        when(identity.getUserId()).thenReturn(userId);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.of(identity));
        when(users.findById(userId)).thenReturn(Optional.of(existing));
        when(accounts.saveGoogleLogin(existing)).thenReturn(existing);

        UserEntity result = service.resolve("google-subject", "person@example.com", "Person", true, "customer");

        assertSame(existing, result);
        assertTrue(existing.isEmailVerified());
        verify(identities, never()).save(any(ExternalIdentityEntity.class));
    }

    @Test
    void signInRejectsAnExistingAccountForAnotherRole() {
        Instant now = Instant.now();
        UserEntity existing = new UserEntity(
                "Person", "person@example.com", "person", "password-hash", now, UserRole.DESIGNER_APPLICANT);
        existing.verifyEmail(now);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.empty());
        when(users.findByEmail("person@example.com")).thenReturn(Optional.of(existing));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.resolve("google-subject", "person@example.com", "Person", true, "customer"));

        assertEquals("This email is already registered. Sign in with your existing account.", error.getReason());
        verify(identities, never()).save(any(ExternalIdentityEntity.class));
    }

    @Test
    void linkedGoogleAccountCannotSwitchRoles() {
        UUID userId = UUID.randomUUID();
        ExternalIdentityEntity identity = mock(ExternalIdentityEntity.class);
        UserEntity existing = verifiedCustomer();
        when(identity.getUserId()).thenReturn(userId);
        when(identities.findByProviderAndProviderSubject("google", "google-subject")).thenReturn(Optional.of(identity));
        when(users.findById(userId)).thenReturn(Optional.of(existing));

        ResponseStatusException designerError = assertThrows(ResponseStatusException.class,
                () -> service.resolve("google-subject", "person@example.com", "Person", true, "designer"));
        ResponseStatusException adminError = assertThrows(ResponseStatusException.class,
                () -> service.resolve("google-subject", "person@example.com", "Person", true, "admin"));

        assertEquals(403, designerError.getStatusCode().value());
        assertEquals(403, adminError.getStatusCode().value());
        verify(accounts, never()).saveGoogleLogin(any());
    }

    private UserEntity verifiedCustomer() {
        Instant now = Instant.now();
        UserEntity user = new UserEntity("Person", "person@example.com", "person", "password-hash", now, UserRole.CUSTOMER);
        user.verifyEmail(now);
        return user;
    }
}
