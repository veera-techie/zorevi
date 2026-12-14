package com.zorevi.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Set;

import com.zorevi.auth.dto.AccountDtos.UserResponse;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.service.UserAccountService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

class AccountAuthenticationServiceTest {
    private AuthenticationManager authenticationManager;
    private UserAccountService accounts;
    private AccountAuthenticationService service;

    @BeforeEach
    void setUp() {
        authenticationManager = mock(AuthenticationManager.class);
        accounts = mock(UserAccountService.class);
        service = new AccountAuthenticationService(authenticationManager, accounts);
    }

    @Test
    void customerAccountCannotSignInOnDesignerOrAdminLogin() {
        UserEntity customer = verifiedUser("customer@example.com", UserRole.CUSTOMER);
        stubAuth(customer);

        ResponseStatusException designerErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("customer@example.com", "Secret@123", "designer"));
        ResponseStatusException adminErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("customer@example.com", "Secret@123", "admin"));

        assertEquals(HttpStatus.FORBIDDEN, designerErr.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, adminErr.getStatusCode());
        verify(accounts, never()).recordLogin(any());
    }

    @Test
    void designerAccountCannotSignInOnCustomerOrAdminLogin() {
        UserEntity designer = verifiedUser("designer@example.com", UserRole.DESIGNER);
        stubAuth(designer);

        ResponseStatusException customerErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("designer@example.com", "Secret@123", "customer"));
        ResponseStatusException adminErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("designer@example.com", "Secret@123", "admin"));

        assertEquals(HttpStatus.FORBIDDEN, customerErr.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, adminErr.getStatusCode());
        verify(accounts, never()).recordLogin(any());
    }

    @Test
    void adminAccountCannotSignInOnCustomerOrDesignerLogin() {
        UserEntity admin = verifiedUser("admin@zorevi.in", UserRole.ADMIN);
        stubAuth(admin);

        ResponseStatusException customerErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("admin@zorevi.in", "Secret@123", "customer"));
        ResponseStatusException designerErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("admin@zorevi.in", "Secret@123", "designer"));

        assertEquals(HttpStatus.FORBIDDEN, customerErr.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, designerErr.getStatusCode());
        verify(accounts, never()).recordLogin(any());
    }

    @Test
    void multiRoleAccountIsRejectedEvenWhenItContainsRequestedRole() {
        Instant now = Instant.now();
        UserEntity multiRole = verifiedUser("multi@example.com", UserRole.CUSTOMER);
        multiRole.addRole(UserRole.DESIGNER, now);
        stubAuth(multiRole);

        ResponseStatusException customerErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("multi@example.com", "Secret@123", "customer"));
        ResponseStatusException designerErr = assertThrows(ResponseStatusException.class,
                () -> service.authenticate("multi@example.com", "Secret@123", "designer"));

        assertEquals(HttpStatus.FORBIDDEN, customerErr.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, designerErr.getStatusCode());
        verify(accounts, never()).recordLogin(any());
    }

    @Test
    void exclusiveRoleAccountAuthenticatesOnMatchingLogin() {
        UserEntity customer = verifiedUser("customer@example.com", UserRole.CUSTOMER);
        stubAuth(customer);
        when(accounts.recordLogin("customer@example.com")).thenReturn(customer);

        Authentication auth = service.authenticate("customer@example.com", "Secret@123", "customer");

        assertSame(customer, auth.getPrincipal());
        verify(accounts).recordLogin("customer@example.com");
    }

    @Test
    void toResponseReturnsOnlyExclusiveRoleOrEmptyForConflict() {
        UserEntity customer = verifiedUser("customer@example.com", UserRole.CUSTOMER);
        UserResponse ok = service.toResponse(customer, "designer");
        assertEquals("customer", ok.role());
        assertEquals(Set.of("customer"), ok.roles());

        UserEntity conflict = verifiedUser("multi@example.com", UserRole.CUSTOMER);
        conflict.addRole(UserRole.DESIGNER, Instant.now());
        UserResponse empty = service.toResponse(conflict, "customer");
        assertEquals("", empty.role());
        assertTrue(empty.roles().isEmpty());
    }

    private void stubAuth(UserEntity user) {
        when(authenticationManager.authenticate(any()))
                .thenReturn(UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities()));
    }

    private UserEntity verifiedUser(String email, UserRole role) {
        Instant now = Instant.now();
        UserEntity user = new UserEntity("Test User", email, "password-hash", now, role);
        user.verifyEmail(now);
        return user;
    }
}
