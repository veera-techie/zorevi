package com.zorevi.security;

import java.util.List;
import com.zorevi.auth.config.EnabledAccountFilter;
import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class DesignerApplicationSecurityConfiguration {
	@Bean
	@Profile("!dev")
	SecurityFilterChain applicationSecurityFilterChain(HttpSecurity http, EnabledAccountFilter enabledAccountFilter) throws Exception {
		CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
		CsrfTokenRequestAttributeHandler csrfRequestHandler = new CsrfTokenRequestAttributeHandler();
		return http
				.cors(Customizer.withDefaults())
				.addFilterBefore(enabledAccountFilter, org.springframework.security.web.access.intercept.AuthorizationFilter.class)
				.csrf(csrf -> csrf.csrfTokenRepository(csrfRepository)
						.csrfTokenRequestHandler(csrfRequestHandler)
						.ignoringRequestMatchers("/api/personal-stylist-applications/**", "/api/designer-applications/**", "/api/partner-applications/**", "/api/public/newsletter", "/api/payment-webhooks/**"))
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
						.requestMatchers("/api/admin/dashboard/**").hasRole("ADMIN")
						.requestMatchers("/api/personal-stylist/catalog/**", "/api/designer/catalog/**").hasAnyRole("PERSONAL_STYLIST", "DESIGNER")
						.requestMatchers("/api/customer/profile/**").hasRole("CUSTOMER")
						.requestMatchers("/api/personal-stylist/profile/**", "/api/designer/profile/**").hasAnyRole("PERSONAL_STYLIST", "DESIGNER")
						.requestMatchers("/api/catalog/**").permitAll()
						.requestMatchers("/api/personal-stylist-applications/**", "/api/designer-applications/**", "/api/partner-applications/**").permitAll()
						.anyRequest().authenticated())
				.build();
	}

	@Bean
	@Profile("!dev")
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(List.of("http://localhost:5173", "http://127.0.0.1:5173"));
		configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		configuration.setAllowedHeaders(List.of("Content-Type", "Accept", "X-XSRF-TOKEN", "Idempotency-Key"));
		configuration.setExposedHeaders(List.of("ETag", "Last-Modified", "X-Profile-Image-Version", "X-Profile-Image-Url"));
		configuration.setAllowCredentials(true);
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/api/personal-stylist-applications/**", configuration);
		source.registerCorsConfiguration("/api/designer-applications/**", configuration);
		source.registerCorsConfiguration("/api/partner-applications/**", configuration);
		source.registerCorsConfiguration("/api/customer/profile/**", configuration);
		source.registerCorsConfiguration("/api/personal-stylist/profile/**", configuration);
		source.registerCorsConfiguration("/api/designer/profile/**", configuration);
		source.registerCorsConfiguration("/api/personal-stylist/catalog/**", configuration);
		source.registerCorsConfiguration("/api/designer/catalog/**", configuration);
		source.registerCorsConfiguration("/api/catalog/**", configuration);
		source.registerCorsConfiguration("/api/public/**", configuration);
		source.registerCorsConfiguration("/api/profile/image/**", configuration);
		source.registerCorsConfiguration("/api/admin/catalog/**", configuration);
		source.registerCorsConfiguration("/api/admin/partners/**", configuration);
		source.registerCorsConfiguration("/api/dashboard/**", configuration);
		source.registerCorsConfiguration("/api/customer/wishlist/**", configuration);
		source.registerCorsConfiguration("/api/customer/reviews/**", configuration);
		source.registerCorsConfiguration("/api/customer/support-tickets/**", configuration);
		source.registerCorsConfiguration("/api/admin/dashboard/**", configuration);
		source.registerCorsConfiguration("/api/personal-stylist/reviews/**", configuration);
		source.registerCorsConfiguration("/api/designer/reviews/**", configuration);
		source.registerCorsConfiguration("/api/personal-stylist/availability/**", configuration);
		source.registerCorsConfiguration("/api/designer/availability/**", configuration);
		source.registerCorsConfiguration("/api/personal-stylist/earnings/**", configuration);
		source.registerCorsConfiguration("/api/designer/earnings/**", configuration);
		source.registerCorsConfiguration("/api/availability/**", configuration);
		source.registerCorsConfiguration("/api/bookings/**", configuration);
		source.registerCorsConfiguration("/api/demo/booking-payments/**", configuration);
		return source;
	}
}
