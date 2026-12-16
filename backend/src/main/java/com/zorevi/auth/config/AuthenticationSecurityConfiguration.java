package com.zorevi.auth.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
public class AuthenticationSecurityConfiguration {
    @Bean
    org.springframework.boot.web.servlet.FilterRegistrationBean<EnabledAccountFilter> enabledAccountFilterServletRegistration(EnabledAccountFilter filter) {
        var registration = new org.springframework.boot.web.servlet.FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    @Order(1)
    SecurityFilterChain authenticationSecurityFilterChain(HttpSecurity http,
            EnabledAccountFilter enabledAccountFilter,
            @Value("${zorevi.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}") String allowedOrigins) throws Exception {
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        CsrfTokenRequestAttributeHandler csrfRequestHandler = new CsrfTokenRequestAttributeHandler();
        return http
                .securityMatcher("/api/auth/**", "/api/admin/**")
                .cors(cors -> cors.configurationSource(authenticationCorsConfigurationSource(allowedOrigins)))
                .csrf(csrf -> csrf.csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(csrfRequestHandler))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .exceptionHandling(exceptions -> exceptions.authenticationEntryPoint(
                        (request, response, exception) -> response.setStatus(HttpStatus.UNAUTHORIZED.value())))
                .addFilterBefore(enabledAccountFilter, org.springframework.security.web.access.intercept.AuthorizationFilter.class)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/api/auth/csrf", "/api/auth/register", "/api/auth/login",
                                "/api/auth/personal-stylist-applicants/register",
                                "/api/auth/designer-applicants/register",
                                "/api/auth/personal-stylist-applications/*/register",
                                "/api/auth/designer-applications/*/register",
                                "/api/auth/google/status", "/api/auth/oauth/google",
                                "/api/auth/email-verification/**", "/api/auth/password-reset/**").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .build();
    }

    private CorsConfigurationSource authenticationCorsConfigurationSource(String allowedOrigins) {
        return request -> {
            CorsConfiguration configuration = new CorsConfiguration();
            configuration.setAllowedOrigins(java.util.Arrays.stream(allowedOrigins.split(","))
                    .map(String::trim).filter(origin -> !origin.isEmpty()).toList());
            configuration.setAllowedMethods(java.util.List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
            configuration.setAllowedHeaders(java.util.List.of("Content-Type", "Accept", "X-XSRF-TOKEN", "Idempotency-Key"));
            configuration.setAllowCredentials(true);
            return configuration;
        };
    }
}
