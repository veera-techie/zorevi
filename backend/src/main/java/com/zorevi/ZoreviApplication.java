package com.zorevi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;
import java.util.TimeZone;

@SpringBootApplication(scanBasePackages = {"com.zorevi", "com.example.backend"})
@EnableScheduling
@EntityScan(basePackages = {"com.zorevi.designer.entity", "com.zorevi.payment.entity", "com.zorevi.user.entity", "com.zorevi.customer.entity", "com.zorevi.admin.entity", "com.zorevi.auth.entity", "com.zorevi.catalog.entity", "com.zorevi.booking.entity", "com.zorevi.dashboard.entity", "com.zorevi.chat.entity", "com.zorevi.wallet.entity", "com.zorevi.partner.entity", "com.zorevi.profile.image.entity"})
@EnableJpaRepositories(basePackages = {"com.zorevi.designer.repository", "com.zorevi.payment.repository", "com.zorevi.user.repository", "com.zorevi.customer.repository", "com.zorevi.admin.repository", "com.zorevi.auth.repository", "com.zorevi.catalog.repository", "com.zorevi.booking.repository", "com.zorevi.dashboard.repository", "com.zorevi.chat.repository", "com.zorevi.wallet.repository", "com.zorevi.partner.repository", "com.zorevi.profile.image.repository"})
public class ZoreviApplication {

	public static void main(String[] args) {
		TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
		SpringApplication.run(ZoreviApplication.class, args);
	}

}
