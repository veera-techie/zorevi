package com.zorevi.auth.service;

import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import com.zorevi.auth.dto.AccountDtos.UserResponse;
import com.zorevi.profile.image.service.ProfileImageService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.service.UserAccountService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountAuthenticationService {
    private final AuthenticationManager authenticationManager;
    private final UserAccountService accounts;
    private final ProfileImageService profileImages;

    @Autowired
    public AccountAuthenticationService(AuthenticationManager authenticationManager,
            UserAccountService accounts, ProfileImageService profileImages) {
        this.authenticationManager = authenticationManager;
        this.accounts = accounts;
        this.profileImages = profileImages;
    }

    public AccountAuthenticationService(AuthenticationManager authenticationManager, UserAccountService accounts) {
        this(authenticationManager, accounts, null);
    }

    public Authentication authenticate(String email, String password, String requestedRole) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(UserAccountService.normalizeEmail(email), password));
        } catch (AuthenticationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
        UserEntity user = (UserEntity) authentication.getPrincipal();
        if (!user.isEmailVerified()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before signing in.");
        UserRole required;
        try { required = UserRole.valueOf(requestedRole.trim().toUpperCase(Locale.ROOT)); }
        catch (Exception exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown account role."); }
        if (!user.getRoles().contains(required)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account does not have that role.");
        UserEntity refreshed = accounts.recordLogin(user.getEmail());
        return UsernamePasswordAuthenticationToken.authenticated(refreshed, null, refreshed.getAuthorities());
    }

    public UserResponse toResponse(UserEntity user, String activeRole) {
        Set<String> roles = user.getRoles().stream().map(role -> role.name().toLowerCase(Locale.ROOT)).collect(Collectors.toUnmodifiableSet());
        String role = activeRole == null ? roles.stream().sorted().findFirst().orElse("customer") : activeRole.toLowerCase(Locale.ROOT);
        String imageUrl = profileImages != null ? profileImages.publicUrl(user.getId()) : null;
        return new UserResponse(user.getId(), user.getAccountUsername(), user.getCustomerCode(), user.getDesignerCode(), user.getFullName(),
                user.getEmail(), role, roles, user.isEmailVerified(), user.getCreatedAt(), imageUrl);
    }
}
