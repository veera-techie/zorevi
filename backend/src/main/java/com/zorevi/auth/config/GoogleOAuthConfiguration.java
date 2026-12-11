package com.zorevi.auth.config;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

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
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

@Configuration
@ConditionalOnProperty(name = "zorevi.google-oauth.enabled", havingValue = "true")
public class GoogleOAuthConfiguration {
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
                .userNameAttributeName("sub")
                .clientName("Google")
                .build();
        return new InMemoryClientRegistrationRepository(google);
    }

    @Bean
    @Order(0)
    SecurityFilterChain googleOAuthFilterChain(HttpSecurity http, AuthenticationSuccessHandler googleSuccessHandler,
            AuthenticationFailureHandler googleFailureHandler) throws Exception {
        return http.securityMatcher("/oauth2/**", "/login/oauth2/**")
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .oauth2Login(oauth -> oauth.successHandler(googleSuccessHandler).failureHandler(googleFailureHandler))
                .build();
    }

    @Bean
    AuthenticationSuccessHandler googleSuccessHandler(GoogleIdentityService identities,
            @Value("${zorevi.frontend-base-url:http://localhost:5173}") String frontendBaseUrl) {
        return (request, response, authentication) -> {
            try {
                OAuth2User principal = (OAuth2User) authentication.getPrincipal();
                Object roleValue = request.getSession().getAttribute("ZOREVI_GOOGLE_ROLE");
                String role = roleValue == null ? "customer" : roleValue.toString();
                boolean termsAccepted = Boolean.TRUE.equals(request.getSession().getAttribute("ZOREVI_GOOGLE_TERMS"));
                boolean emailVerified = principal instanceof org.springframework.security.oauth2.core.oidc.user.OidcUser oidcUser
                        ? Boolean.TRUE.equals(oidcUser.getClaim("email_verified"))
                        : Boolean.TRUE.equals(principal.getAttribute("email_verified"));
                UserEntity user = identities.resolve(principal.getAttribute("sub"), principal.getAttribute("email"),
                        principal.getAttribute("name"), emailVerified, role, termsAccepted);
                Authentication appAuthentication = org.springframework.security.authentication.UsernamePasswordAuthenticationToken
                        .authenticated(user, null, user.getAuthorities());
                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(appAuthentication);
                SecurityContextHolder.setContext(context);
                new HttpSessionSecurityContextRepository().saveContext(context, request, response);
                request.getSession().setAttribute("ZOREVI_ACTIVE_ROLE", role.toLowerCase());
                request.getSession().removeAttribute("ZOREVI_GOOGLE_ROLE");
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
                request.getSession().invalidate();
                response.sendRedirect(frontendBaseUrl + "/auth/oauth/callback?error=" +
                        URLEncoder.encode("google_signin_failed", StandardCharsets.UTF_8));
            }
        };
    }

    @Bean
    AuthenticationFailureHandler googleFailureHandler(
            @Value("${zorevi.frontend-base-url:http://localhost:5173}") String frontendBaseUrl) {
        return (HttpServletRequest request, HttpServletResponse response, org.springframework.security.core.AuthenticationException exception) ->
                response.sendRedirect(frontendBaseUrl + "/auth/oauth/callback?error=google_signin_failed");
    }
}
