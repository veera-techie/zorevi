package com.zorevi.auth.controller;

import java.util.Locale;
import com.zorevi.auth.dto.AccountDtos.EmailRequest;
import com.zorevi.auth.dto.AccountDtos.LoginRequest;
import com.zorevi.auth.dto.AccountDtos.MessageResponse;
import com.zorevi.auth.dto.AccountDtos.RegisterRequest;
import com.zorevi.auth.dto.AccountDtos.RegistrationResponse;
import com.zorevi.auth.dto.AccountDtos.ResetPasswordRequest;
import com.zorevi.auth.dto.AccountDtos.UserResponse;
import com.zorevi.auth.dto.AccountDtos.VerifyRequest;
import com.zorevi.auth.service.AccountAuthenticationService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.service.UserAccountService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final HttpSessionSecurityContextRepository CONTEXT_REPOSITORY = new HttpSessionSecurityContextRepository();
    private final UserAccountService accounts;
    private final AccountAuthenticationService authenticationService;
    @Value("${zorevi.google-oauth.enabled:false}") private boolean googleOAuthEnabled;
    @Value("${zorevi.backend-base-url:http://localhost:8080}") private String backendBaseUrl;

    public AuthController(UserAccountService accounts, AccountAuthenticationService authenticationService) {
        this.accounts = accounts;
        this.authenticationService = authenticationService;
    }

    @GetMapping("/csrf")
    public CsrfResponse csrf(CsrfToken token) { return new CsrfResponse(token.getHeaderName(), token.getToken()); }

    @GetMapping("/google/status")
    public GoogleStatus googleStatus() { return new GoogleStatus(googleOAuthEnabled); }

    @GetMapping("/oauth/google")
    public void startGoogle(@RequestParam(defaultValue = "customer") String role,
<<<<<<< HEAD
                            @RequestParam(defaultValue = "false") boolean termsAccepted,
                            @RequestParam(required = false) String returnTo,
=======
>>>>>>> ffceb4bd1739d8b57a66f9b50fba3975681d2616
                            HttpSession session, HttpServletResponse response) throws java.io.IOException {
        if (!googleOAuthEnabled) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Google sign-in is not configured.");
        if (!java.util.Set.of("customer", "designer", "admin").contains(role.toLowerCase(Locale.ROOT))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown sign-in role.");
        }
        session.setAttribute("ZOREVI_GOOGLE_ROLE", role.toLowerCase(Locale.ROOT));
<<<<<<< HEAD
        session.setAttribute("ZOREVI_GOOGLE_TERMS", termsAccepted);
        if (returnTo != null && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
            session.setAttribute("ZOREVI_GOOGLE_RETURN_TO", returnTo);
        }
=======
>>>>>>> ffceb4bd1739d8b57a66f9b50fba3975681d2616
        response.sendRedirect(backendBaseUrl + "/oauth2/authorization/google");
    }

    @PostMapping("/register")
    public RegistrationResponse register(@Valid @RequestBody RegisterRequest request) {
        UserEntity user = accounts.register(request);
        return new RegistrationResponse("Check your email for a verification code.", user.getEmail(),
                user.getAccountUsername(), user.getCustomerCode());
    }

    @PostMapping("/designer-applicants/register")
    public RegistrationResponse registerDesignerApplicant(@Valid @RequestBody DesignerApplicantRegistrationRequest request) {
        UserEntity user = accounts.registerDesignerApplicant(request.fullName(), request.email(), request.password(), request.termsAccepted());
        return new RegistrationResponse("Check your email for a verification code.", user.getEmail(),
                user.getAccountUsername(), user.getCustomerCode());
    }

    @PostMapping("/login")
    public UserResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest servletRequest,
                              HttpServletResponse servletResponse) {
        Authentication authentication = authenticationService.authenticate(request.identifier(), request.password(), request.role());
        if (servletRequest.getSession(false) != null) servletRequest.changeSessionId();
        saveAuthentication(authentication, servletRequest, servletResponse);
        servletRequest.getSession(true).setAttribute("ZOREVI_ACTIVE_ROLE", request.role().toLowerCase(Locale.ROOT));
        return authenticationService.toResponse((UserEntity) authentication.getPrincipal(), request.role());
    }

    @GetMapping("/me")
    public UserResponse me(Authentication authentication, jakarta.servlet.http.HttpSession session) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return authenticationService.toResponse(user, (String) session.getAttribute("ZOREVI_ACTIVE_ROLE"));
    }

    @PostMapping("/logout")
    public MessageResponse logout(Authentication authentication, HttpServletRequest request, HttpServletResponse response) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        return new MessageResponse("Signed out.");
    }

    @PostMapping("/email-verification/resend")
    public MessageResponse resend(@Valid @RequestBody EmailRequest request) {
        accounts.resendVerification(request.email());
        return new MessageResponse("If the account needs verification, a code has been sent.");
    }

    @PostMapping("/email-verification/verify")
    public UserResponse verify(@Valid @RequestBody VerifyRequest request, HttpServletRequest servletRequest,
                               HttpServletResponse servletResponse) {
        UserEntity user = accounts.verifyEmail(request.email(), request.code());
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
        if (servletRequest.getSession(false) != null) servletRequest.changeSessionId();
        saveAuthentication(authentication, servletRequest, servletResponse);
        String activeRole = user.getRoles().contains(com.zorevi.user.entity.UserRole.DESIGNER_APPLICANT)
                ? "designer_applicant" : "customer";
        servletRequest.getSession(true).setAttribute("ZOREVI_ACTIVE_ROLE", activeRole);
        return authenticationService.toResponse(user, activeRole);
    }

    @PostMapping("/password-reset/request")
    public MessageResponse requestReset(@Valid @RequestBody EmailRequest request) {
        accounts.requestPasswordReset(request.email());
        return new MessageResponse("If an account exists, a password reset code has been sent.");
    }

    @PostMapping("/password-reset/confirm")
    public MessageResponse confirmReset(@Valid @RequestBody ResetPasswordRequest request) {
        accounts.resetPassword(request.email(), request.code(), request.newPassword());
        return new MessageResponse("Password updated. You can now sign in.");
    }

    private void saveAuthentication(Authentication authentication, HttpServletRequest request, HttpServletResponse response) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        CONTEXT_REPOSITORY.saveContext(context, request, response);
    }

    public record CsrfResponse(String headerName, String token) {}
    public record GoogleStatus(boolean enabled) {}
    public record DesignerApplicantRegistrationRequest(
            @NotBlank @Size(min = 2, max = 160) String fullName,
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(min = 8, max = 72)
            @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).+$",
                    message = "Password must be 8-72 characters and include uppercase, lowercase, a number, and a special character.") String password,
            boolean termsAccepted) {}
}
