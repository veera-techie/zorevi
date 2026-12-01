package com.zorevi.security;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/** Local demo access for the ZIP payment workflow; production uses the secured chain. */
@Configuration
@Profile("dev")
public class PaymentDemoSecurityConfiguration {

    @Bean
    SecurityFilterChain paymentDemoSecurityFilterChain(HttpSecurity http)
            throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.ignoringRequestMatchers(
                        "/api/designer-applications/**",
                        "/api/customers/**",
                        "/api/email-otp/**",
                        "/api/sms-otp/**",
                        "/api/payment-access/**",
                        "/api/payments/**",
                        "/api/demo/payments/**",
                        "/api/receipts/**"))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(
                                "/",
                                "/index.html",
                                "/script.js",
                                "/style.css",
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
                "GET", "POST", "OPTIONS"));
        configuration.setAllowedHeaders(List.of(
                "Content-Type", "Accept"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
