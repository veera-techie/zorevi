package com.zorevi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = {"com.zorevi", "com.example.backend"})
@EntityScan(basePackages = {"com.zorevi.designer.entity", "com.zorevi.payment.entity"})
@EnableJpaRepositories(basePackages = {"com.zorevi.designer.repository", "com.zorevi.payment.repository"})
public class ZoreviApplication {

	public static void main(String[] args) {
		SpringApplication.run(ZoreviApplication.class, args);
	}

}
