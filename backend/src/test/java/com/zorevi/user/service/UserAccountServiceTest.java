package com.zorevi.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.zorevi.auth.dto.AccountDtos.RegisterRequest;
import com.zorevi.auth.service.AccountEmailService;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.AuthChallengeRepository;
import com.zorevi.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

class UserAccountServiceTest {
    private UserRepository users;
    private CustomerProfileRepository customerProfiles;
    private AuthChallengeRepository challenges;
    private PasswordEncoder passwordEncoder;
    private AccountEmailService emailSender;
    private UserAccountService service;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        customerProfiles = mock(CustomerProfileRepository.class);
        challenges = mock(AuthChallengeRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        emailSender = mock(AccountEmailService.class);
        service = new UserAccountService(users, customerProfiles, challenges, passwordEncoder, emailSender);

        when(passwordEncoder.encode(any())).thenAnswer(inv -> "encoded:" + inv.getArgument(0));
        when(users.saveAndFlush(any(UserEntity.class))).thenAnswer(inv -> {
            UserEntity entity = inv.getArgument(0);
            if (entity.getId() == null) ReflectionTestUtils.setField(entity, "id", UUID.randomUUID());
            return entity;
        });
    }

    @Test
    void customerRegistrationAssignsOnlyCustomerRole() {
        when(users.existsByEmail("customer@example.com")).thenReturn(false);
        when(users.existsByCustomerCode(any())).thenReturn(true, false);

        UserEntity created = service.register(new RegisterRequest(
                "Priya Sharma", "customer@example.com", "priya_s", "Strong@123", true));

        assertEquals(Set.of(UserRole.CUSTOMER), created.getRoles());
        assertTrue(created.getCustomerCode().matches("^ZCU-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        assertNull(created.getDesignerCode());
        assertTrue(created.getId() instanceof UUID);
        verify(users, times(2)).existsByCustomerCode(any());
    }

    @Test
    void designerApplicantRegistrationAssignsOnlyDesignerApplicantRole() {
        when(users.existsByEmail("applicant@example.com")).thenReturn(false);

        UserEntity created = service.registerDesignerApplicant(
                "Aarohi Applicant", "applicant@example.com", "Strong@123", true);

        assertEquals(Set.of(UserRole.PERSONAL_STYLIST_APPLICANT), created.getRoles());
    }

    @Test
    void bootstrapAdminCreatesNewAdminWithExclusiveAdminRole() {
        when(users.findByEmail("admin@zorevi.in")).thenReturn(Optional.empty());
        when(users.findByUsername("admin")).thenReturn(Optional.empty());

        service.bootstrapAdmin("admin@zorevi.in", "Zorevi Admin", "Strong@123");

        ArgumentCaptor<UserEntity> saved = ArgumentCaptor.forClass(UserEntity.class);
        verify(users).saveAndFlush(saved.capture());
        assertEquals(Set.of(UserRole.ADMIN), saved.getValue().getRoles());
    }

    @Test
    void bootstrapAdminNormalizesExistingAdminWithExtraRoles() {
        Instant now = Instant.now();
        UserEntity existingAdmin = new UserEntity("Admin", "admin@zorevi.in", "admin", "encoded:Strong@123", now, UserRole.ADMIN);
        ReflectionTestUtils.setField(existingAdmin, "id", UUID.randomUUID());
        existingAdmin.verifyEmail(now);
        existingAdmin.addRole(UserRole.CUSTOMER, now);
        existingAdmin.addRole(UserRole.DESIGNER, now);

        when(users.findByEmail("admin@zorevi.in")).thenReturn(Optional.of(existingAdmin));
        when(users.findByUsername("admin")).thenReturn(Optional.of(existingAdmin));

        service.bootstrapAdmin("admin@zorevi.in", "Zorevi Admin", "Strong@123");

        assertEquals(Set.of(UserRole.ADMIN), existingAdmin.getRoles());
        verify(users).save(existingAdmin);
    }

    @Test
    void bootstrapAdminRejectsUnapprovedPromotionAndPromotesOnlyWhenExplicitlyAuthorized() {
        Instant now = Instant.now();
        UserEntity existingCustomer = new UserEntity("User", "user@zorevi.in", "user1", "encoded:Strong@123", now, UserRole.CUSTOMER);
        ReflectionTestUtils.setField(existingCustomer, "id", UUID.randomUUID());
        existingCustomer.verifyEmail(now);
        existingCustomer.addRole(UserRole.DESIGNER, now);

        when(users.findByEmail("user@zorevi.in")).thenReturn(Optional.of(existingCustomer));
        when(users.findByUsername("admin")).thenReturn(Optional.empty());
        when(passwordEncoder.matches("Strong@123", "encoded:Strong@123")).thenReturn(true);

        assertThrows(IllegalStateException.class,
                () -> service.bootstrapAdmin("user@zorevi.in", "Zorevi Admin", "Strong@123", false));
        assertEquals(Set.of(UserRole.CUSTOMER, UserRole.PERSONAL_STYLIST), existingCustomer.getRoles());

        service.bootstrapAdmin("user@zorevi.in", "Zorevi Admin", "Strong@123", true);

        assertEquals(Set.of(UserRole.ADMIN), existingCustomer.getRoles());
        assertEquals("admin", existingCustomer.getAccountUsername());
        verify(users).save(existingCustomer);
    }
}
