package com.zorevi.security;

import java.util.List;
import com.zorevi.auth.config.EnabledAccountFilter;
import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/** Local demo access for the ZIP payment workflow; production uses the secured chain. */
@Configuration
@Profile("dev")
public class PaymentDemoSecurityConfiguration {

    @Bean
    SecurityFilterChain paymentDemoSecurityFilterChain(HttpSecurity http, EnabledAccountFilter enabledAccountFilter)
            throws Exception {
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        CsrfTokenRequestAttributeHandler csrfRequestHandler = new CsrfTokenRequestAttributeHandler();
        return http
                .cors(Customizer.withDefaults())
                .addFilterBefore(enabledAccountFilter, org.springframework.security.web.access.intercept.AuthorizationFilter.class)
                .csrf(csrf -> csrf.csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(csrfRequestHandler)
                        .ignoringRequestMatchers(
                                "/api/personal-stylist-applications/**",
                                "/api/designer-applications/**",
                                "/api/partner-applications/**",
                                "/api/public/newsletter",
                                "/api/customers/**",
                                "/api/email-otp/**",
                                "/api/sms-otp/**",
                                "/api/payment-access/**",
                                "/api/payments/**",
                                "/api/demo/payments/**",
                                "/api/payment-webhooks/**",
                                "/api/receipts/**"))
                .authorizeHttpRequests(authorize -> authorize
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
						.requestMatchers("/api/admin/**").hasRole("ADMIN")
						.requestMatchers("/api/personal-stylist/availability/**", "/api/designer/availability/**").hasAnyRole("PERSONAL_STYLIST", "DESIGNER")
						.requestMatchers("/api/personal-stylist/earnings/**", "/api/designer/earnings/**").hasAnyRole("PERSONAL_STYLIST", "DESIGNER")
						.requestMatchers("/api/bookings/**").authenticated()
						.requestMatchers("/api/demo/booking-payments/**").authenticated()
						.requestMatchers("/api/payment-webhooks/**").permitAll()
						.requestMatchers("/api/availability/**").permitAll()
						.requestMatchers("/api/public/website-reviews", "/api/public/newsletter").permitAll()
						.requestMatchers("/api/profile/image/**").permitAll()
						.requestMatchers("/api/admin/catalog/**", "/api/admin/partners/**").hasRole("ADMIN")
						.requestMatchers("/api/personal-stylist/catalog/**", "/api/designer/catalog/**").hasAnyRole("PERSONAL_STYLIST", "DESIGNER")
                        .requestMatchers("/api/customer/profile/**").hasRole("CUSTOMER")
                        .requestMatchers("/api/personal-stylist/profile/**", "/api/designer/profile/**").hasAnyRole("PERSONAL_STYLIST", "DESIGNER")
                        .requestMatchers("/api/catalog/**").permitAll()
                        .requestMatchers("/api/partner-applications/**").permitAll()
                        .requestMatchers(
                                "/",
                                "/index.html",
                                "/script.js",
                                "/style.css",
                                "/api/personal-stylist-applications/**",
                                "/api/designer-applications/**",
                                "/api/customers/**",
                                "/api/email-otp/**",
                                "/api/sms-otp/**",
                                "/api/payment-access/**",
                                "/api/payments/**",
                                "/api/demo/payments/**",
                                "/api/receipts/**").permitAll()
                        .anyRequest().authenticated())
                .build();
    }

    @Bean
    CorsConfigurationSource paymentDemoCorsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173"));
        configuration.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of(
                "Content-Type", "Accept", "X-XSRF-TOKEN", "Idempotency-Key"));
        configuration.setExposedHeaders(List.of(
                "ETag", "Last-Modified", "X-Profile-Image-Version", "X-Profile-Image-Url"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
