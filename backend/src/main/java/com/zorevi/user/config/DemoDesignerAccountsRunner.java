package com.zorevi.user.config;

import java.time.Instant;
import java.util.List;

import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.designer.service.DesignerProfileService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the frontend's fictional designer accounts for local development only. */
@Component
@Profile("dev")
@Order(1)
public class DemoDesignerAccountsRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDesignerAccountsRunner.class);
    private static final String DEMO_PASSWORD = "DemoDesigner@2026!";
    private static final List<DemoAccount> ACCOUNTS = List.of(
            new DemoAccount("Aarohi Mehta", "aarohi@zorevi.in", "aaroh"),
            new DemoAccount("Rohan Varma", "rohan.verma@zorevi.in", "rohan"),
            new DemoAccount("Sana Khurana", "sana.khurana@zorevi.in", "sana."),
            new DemoAccount("Arjun Desai", "arjun.desai@zorevi.in", "arjun"),
            new DemoAccount("Diya Sharma", "diya.sharma@zorevi.in", "diya."),
            new DemoAccount("Ananya Rao", "ananya.rao@zorevi.in", "anany"),
            new DemoAccount("Kabir Malhotra", "kabir.malhotra@zorevi.in", "kabir"),
            new DemoAccount("Meera Iyer", "meera.iyer@zorevi.in", "meera"),
            new DemoAccount("Priya Nair", "priya.nair@zorevi.in", "priya"),
            new DemoAccount("Dev Shah", "dev.shah@zorevi.in", "dev.s"),
            new DemoAccount("Aisha Khan", "aisha.khan@zorevi.in", "aisha"),
            new DemoAccount("Vikram Rao", "vikram.rao@zorevi.in", "vikra")
    );

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final DesignerProfileService designerProfiles;

    public DemoDesignerAccountsRunner(UserRepository users, PasswordEncoder passwordEncoder, DesignerProfileService designerProfiles) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.designerProfiles = designerProfiles;
    }

    @Override
    public void run(ApplicationArguments args) {
        Instant now = Instant.now();
        int created = 0;
        for (DemoAccount account : ACCOUNTS) {
            UserEntity user = users.findByEmail(account.email()).orElse(null);
            if (user == null) {
                user = new UserEntity(account.name(), account.email(), account.username(),
                        passwordEncoder.encode(DEMO_PASSWORD), now, UserRole.DESIGNER);
                user.verifyEmail(now);
                user = users.saveAndFlush(user);
                created++;
            }
            designerProfiles.ensureDevelopmentProfile(user);
        }
        log.info("Development demo designer seed complete; created {} of {} accounts.", created, ACCOUNTS.size());
    }

    private record DemoAccount(String name, String email, String username) {}
}
