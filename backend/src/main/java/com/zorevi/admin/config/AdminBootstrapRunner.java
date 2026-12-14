package com.zorevi.admin.config;

import com.zorevi.user.service.UserAccountService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "zorevi.admin.bootstrap.enabled", havingValue = "true")
public class AdminBootstrapRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);
    private final UserAccountService accounts;
    @Value("${zorevi.admin.bootstrap.email:}") private String email;
    @Value("${zorevi.admin.bootstrap.name:Zorevi Administrator}") private String name;
    @Value("${zorevi.admin.bootstrap.password:}") private String password;
    @Value("${zorevi.admin.bootstrap.promote-existing:false}") private boolean promoteExisting;

    public AdminBootstrapRunner(UserAccountService accounts) { this.accounts = accounts; }

    @Override
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.info("Admin bootstrap skipped because ADMIN_BOOTSTRAP_EMAIL or ADMIN_BOOTSTRAP_PASSWORD is not configured.");
            return;
        }
        accounts.bootstrapAdmin(email, name, password, promoteExisting);
    }
}
