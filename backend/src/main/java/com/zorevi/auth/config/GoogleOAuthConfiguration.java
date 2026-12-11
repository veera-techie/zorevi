package com.zorevi.auth.config;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

import com.zorevi.auth.service.GoogleIdentityService;
import com.zorevi.user.entity.UserEntity;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.server.ResponseStatusException;

@Configuration
@ConditionalOnProperty(name = "zorevi.google-oauth.enabled", havingValue = "true")
public class GoogleOAuthConfiguration {
    private static final org.slf4j.Logger LOGGER = org.slf4j.LoggerFactory.getLogger(GoogleOAuthConfiguration.class);
    private static final Set<String> GOOGLE_ROLES = Set.of("customer", "designer", "admin");

    @Bean
    ClientRegistrationRepository clientRegistrationRepository(
            @Value("${zorevi.google-oauth.client-id:}") String clientId,
            @Value("${zorevi.google-oauth.client-secret:}") String clientSecret,
            @Value("${zorevi.backend-base-url:http://localhost:8080}") String backendBaseUrl) {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            throw new IllegalStateException("Google OAuth is enabled but GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET are empty.");
        }
        ClientRegistration google = ClientRegistration.withRegistrationId("google")
                .clientId(clientId).clientSecret(clientSecret)
                .clientAuthenticationMethod(org.springframework.security.oauth2.core.ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri(backendBaseUrl + "/login/oauth2/code/google")
                .scope("openid", "profile", "email")
                .authorizationUri("https://accounts.google.com/o/oauth2/v2/auth")
                .tokenUri("https://oauth2.googleapis.com/token")
                .userInfoUri("https://openidconnect.googleapis.com/v1/userinfo")
                .jwkSetUri("https://www.googleapis.com/oauth2/v3/certs")
                .userNameAttributeName("sub")
                .clientName("Google")
                .build();
        return new InMemoryClientRegistrationRepository(google);
    }

    @Bean
    @Order(0)
    SecurityFilterChain googleOAuthFilterChain(HttpSecurity http, AuthenticationSuccessHandler googleSuccessHandler,
            AuthenticationFailureHandler googleFailureHandler,
            OAuth2AuthorizationRequestResolver googleAuthorizationRequestResolver) throws Exception {
        return http.securityMatcher("/oauth2/**", "/login/oauth2/**")
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .oauth2Login(oauth -> oauth
                        .authorizationEndpoint(endpoint -> endpoint.authorizationRequestResolver(googleAuthorizationRequestResolver))
                        .successHandler(googleSuccessHandler)
                        .failureHandler(googleFailureHandler))
                .build();
    }

    @Bean
    OAuth2AuthorizationRequestResolver googleAuthorizationRequestResolver(
            ClientRegistrationRepository clientRegistrations) {
        DefaultOAuth2AuthorizationRequestResolver resolver =
                new DefaultOAuth2AuthorizationRequestResolver(clientRegistrations, "/oauth2/authorization");
        resolver.setAuthorizationRequestCustomizer(
                builder -> builder.additionalParameters(parameters -> parameters.put("prompt", "select_account")));
        return resolver;
    }

    @Bean
    AuthenticationSuccessHandler googleSuccessHandler(GoogleIdentityService identities,
            @Value("${zorevi.frontend-base-url:http://localhost:5173}") String frontendBaseUrl) {
        return (request, response, authentication) -> {
            try {
                OAuth2User principal = (OAuth2User) authentication.getPrincipal();
                Object roleValue = request.getSession().getAttribute("ZOREVI_GOOGLE_ROLE");
                String role = roleValue == null ? "customer" : roleValue.toString();
                boolean emailVerified = principal instanceof org.springframework.security.oauth2.core.oidc.user.OidcUser oidcUser
                        ? Boolean.TRUE.equals(oidcUser.getClaim("email_verified"))
                        : Boolean.TRUE.equals(principal.getAttribute("email_verified"));
                UserEntity user = identities.resolve(principal.getAttribute("sub"), principal.getAttribute("email"),
                        principal.getAttribute("name"), emailVerified, role);
                Authentication appAuthentication = org.springframework.security.authentication.UsernamePasswordAuthenticationToken
                        .authenticated(user, null, user.getAuthorities());
                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(appAuthentication);
                SecurityContextHolder.setContext(context);
                new HttpSessionSecurityContextRepository().saveContext(context, request, response);
                request.getSession().setAttribute("ZOREVI_ACTIVE_ROLE", role.toLowerCase());
                request.getSession().removeAttribute("ZOREVI_GOOGLE_ROLE");
<<<<<<< HEAD
                request.getSession().removeAttribute("ZOREVI_GOOGLE_TERMS");
                Object returnToValue = request.getSession().getAttribute("ZOREVI_GOOGLE_RETURN_TO");
                request.getSession().removeAttribute("ZOREVI_GOOGLE_RETURN_TO");
                String callbackUrl = frontendBaseUrl + "/auth/oauth/callback";
                if (returnToValue instanceof String returnTo
                        && returnTo.startsWith("/")
                        && !returnTo.startsWith("//")) {
                    callbackUrl += "?returnTo=" + URLEncoder.encode(returnTo, StandardCharsets.UTF_8);
                }
                response.sendRedirect(callbackUrl);
            } catch (Exception exception) {
=======
                response.sendRedirect(frontendBaseUrl + "/auth/oauth/callback");
            } catch (RuntimeException exception) {
                String errorCode = googleErrorCode(exception);
                if ("google_signin_failed".equals(errorCode)) {
                    LOGGER.error("Google OAuth account resolution failed.", exception);
                } else {
                    LOGGER.info("Google OAuth sign-in was rejected: {}", errorCode);
                }
                Object requestedRole = request.getSession().getAttribute("ZOREVI_GOOGLE_ROLE");
                String role = requestedRole == null ? "customer" : requestedRole.toString().toLowerCase(Locale.ROOT);
>>>>>>> ffceb4bd1739d8b57a66f9b50fba3975681d2616
                request.getSession().invalidate();
                redirectToCallback(response, frontendBaseUrl, errorCode, role, null);
            }
        };
    }

    @Bean
    AuthenticationFailureHandler googleFailureHandler(
            @Value("${zorevi.frontend-base-url:http://localhost:5173}") String frontendBaseUrl) {
        return (HttpServletRequest request, HttpServletResponse response, org.springframework.security.core.AuthenticationException exception) -> {
            Object requestedRole = request.getSession().getAttribute("ZOREVI_GOOGLE_ROLE");
            String role = requestedRole == null ? "customer" : requestedRole.toString().toLowerCase(Locale.ROOT);
            String providerErrorCode = googleProviderErrorCode(exception);
            LOGGER.error("Google OAuth callback failed ({}; {}).", providerErrorCode, exception.getClass().getSimpleName());
            redirectToCallback(response, frontendBaseUrl, "google_signin_failed", role, providerErrorCode);
        };
    }

    private static String googleErrorCode(RuntimeException exception) {
        if (!(exception instanceof ResponseStatusException statusException)) return "google_signin_failed";
        String reason = statusException.getReason() == null ? "" : statusException.getReason().toLowerCase(Locale.ROOT);
        if (reason.contains("verify")) return "email_verification_required";
        if (reason.contains("disabled")) return "account_unavailable";
        if (reason.contains("different role") || reason.contains("sign-in role")) return "role_mismatch";
        if (statusException.getStatusCode().value() == 409 || reason.contains("already registered")) {
            return "account_exists";
        }
        return "google_signin_failed";
    }

    private static String googleProviderErrorCode(org.springframework.security.core.AuthenticationException exception) {
        if (exception instanceof OAuth2AuthenticationException oauthException) {
            String errorCode = oauthException.getError().getErrorCode();
            if (errorCode != null && errorCode.matches("[a-zA-Z0-9_-]{1,60}")) return errorCode.toLowerCase(Locale.ROOT);
        }
        return "authentication_failed";
    }

    private static void redirectToCallback(HttpServletResponse response, String frontendBaseUrl,
            String errorCode, String requestedRole, String providerErrorCode) throws java.io.IOException {
        String role = GOOGLE_ROLES.contains(requestedRole) ? requestedRole : "customer";
        response.sendRedirect(frontendBaseUrl + "/auth/oauth/callback?error="
                + URLEncoder.encode(errorCode, StandardCharsets.UTF_8) + "&role="
                + URLEncoder.encode(role, StandardCharsets.UTF_8)
                + (providerErrorCode == null ? "" : "&oauthError="
                        + URLEncoder.encode(providerErrorCode, StandardCharsets.UTF_8)));
    }
}
