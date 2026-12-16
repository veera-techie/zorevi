package com.zorevi.user.config;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.entity.DesignerStoreLocationEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.designer.repository.DesignerStoreLocationRepository;
import com.zorevi.designer.service.DesignerProfileService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import tools.jackson.databind.json.JsonMapper;

/** Creates and enriches the documented demo personal stylist accounts in dev and prod profiles. */
@Component
@Profile({"dev", "prod"})
@Order(1)
public class DemoDesignerAccountsRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDesignerAccountsRunner.class);
    private static final String DEMO_PASSWORD = "DemoDesigner@2026!";
    private static final List<DemoAccount> ACCOUNTS = List.of(
            new DemoAccount("Aarohi Mehta", "aarohi@zorevi.in", "aaroh", "Personal Stylist", "Hyderabad", "6 years",
                    new BigDecimal("499.00"), "/assets/images/stylist-editorial-1.jpg",
                    List.of("Wedding", "Festive", "Ethnic", "Bridal"),
                    "Expert personal stylist specializing in festive trousseaus, modern ethnic silhouettes, and curated mall shopping.",
                    "Inorbit Mall", "Madhapur, Hyderabad - 500081"),
            new DemoAccount("Rohan Varma", "rohan.verma@zorevi.in", "rohan", "Personal Stylist", "Hyderabad", "7 years",
                    new BigDecimal("599.00"), "/assets/images/stylist-editorial-2.jpg",
                    List.of("Men's Style", "Corporate", "Casual", "Formal"),
                    "Menswear personal stylist focused on sharp corporate wardrobes, smart casual layering, and occasion tailoring.",
                    "Sarath City Capital Mall", "Kondapur, Hyderabad - 500084"),
            new DemoAccount("Sana Khurana", "sana.khurana@zorevi.in", "sana.", "Personal Stylist", "Hyderabad", "8 years",
                    new BigDecimal("799.00"), "/assets/images/stylist-editorial-3.jpg",
                    List.of("Bridal", "Occasion Wear", "Handloom", "Festive"),
                    "Personal stylist guiding brides and families through handloom weaves, occasion ensembles, and coordinated styling.",
                    "GVK One Mall", "Banjara Hills, Hyderabad - 500034"),
            new DemoAccount("Arjun Desai", "arjun.desai@zorevi.in", "arjun", "Personal Stylist", "Hyderabad", "5 years",
                    new BigDecimal("499.00"), "/assets/images/stylist-editorial-4.jpg",
                    List.of("Street Style", "Western", "Fusion", "Casual"),
                    "Contemporary personal stylist curating effortless everyday looks, fusion wear, and weekend mall edits.",
                    "The Forum Sujana Mall", "Kukatpally, Hyderabad - 500072"),
            new DemoAccount("Diya Sharma", "diya.sharma@zorevi.in", "diya.", "Personal Stylist", "Hyderabad", "4 years",
                    new BigDecimal("549.00"), "/assets/images/designer-diya.jpg",
                    List.of("Western", "Corporate", "Capsule Wardrobe"),
                    "Wardrobe consultant helping professionals build versatile workwear and weekend capsule wardrobes.",
                    "Inorbit Mall", "Madhapur, Hyderabad - 500081"),
            new DemoAccount("Ananya Rao", "ananya.rao@zorevi.in", "anany", "Personal Stylist", "Hyderabad", "9 years",
                    new BigDecimal("899.00"), "/assets/images/designer-ananya.jpg",
                    List.of("Traditional", "Ethnic", "Wedding", "Family"),
                    "Senior ethnic and wedding personal stylist known for color-matched family shopping and artisanal silk pairing.",
                    "GVK One Mall", "Banjara Hills, Hyderabad - 500034"),
            new DemoAccount("Kabir Malhotra", "kabir.malhotra@zorevi.in", "kabir", "Personal Stylist", "Hyderabad", "5 years",
                    new BigDecimal("649.00"), "/assets/images/designer-arjun.jpg",
                    List.of("Corporate", "Groom", "Men's Style"),
                    "Tailoring and menswear stylist specializing in wedding sherwanis, cocktail suits, and executive styling.",
                    "Sarath City Capital Mall", "Kondapur, Hyderabad - 500084"),
            new DemoAccount("Meera Iyer", "meera.iyer@zorevi.in", "meera", "Personal Stylist", "Hyderabad", "10 years",
                    new BigDecimal("999.00"), "/assets/images/designer-meera.jpg",
                    List.of("Bridal", "Traditional", "Luxury"),
                    "Luxury bridal and heritage occasion stylist curating complete celebration wardrobes across premier malls and ateliers.",
                    "GVK One Mall", "Banjara Hills, Hyderabad - 500034"),
            new DemoAccount("Priya Nair", "priya.nair@zorevi.in", "priya", "Personal Stylist", "Mumbai", "7 years",
                    new BigDecimal("799.00"), "/assets/images/designer-priya.jpg",
                    List.of("Bridal", "Festive", "Western"),
                    "Mumbai-based personal stylist blending effortless coastal glamour with structured occasion wear.",
                    "Partner Brand Stores", "Bandra West, Mumbai"),
            new DemoAccount("Dev Shah", "dev.shah@zorevi.in", "dev.s", "Personal Stylist", "Mumbai", "5 years",
                    new BigDecimal("649.00"), "/assets/images/designer-dev.jpg",
                    List.of("Men's Style", "Casual", "Corporate"),
                    "Smart-casual and corporate menswear stylist focused on breathable tailoring and clean everyday outfits.",
                    "Partner Brand Stores", "Andheri West, Mumbai"),
            new DemoAccount("Aisha Khan", "aisha.khan@zorevi.in", "aisha", "Personal Stylist", "Bengaluru", "6 years",
                    new BigDecimal("699.00"), "/assets/images/designer-aisha.jpg",
                    List.of("Western", "Corporate", "Couple"),
                    "Personal stylist in Bengaluru crafting polished tech-corporate, travel, and couple occasion wardrobes.",
                    "Partner Brand Stores", "Indiranagar, Bengaluru"),
            new DemoAccount("Vikram Rao", "vikram.rao@zorevi.in", "vikra", "Personal Stylist", "Bengaluru", "8 years",
                    new BigDecimal("749.00"), "/assets/images/designer-vikram.jpg",
                    List.of("Groom", "Family", "Men's Style"),
                    "Occasion and family shopping stylist guiding grooms and families through coordinated festive attire.",
                    "Partner Brand Stores", "Koramangala, Bengaluru")
    );

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final DesignerProfileService designerProfiles;
    private final DesignerProfileRepository profileRepo;
    private final DesignerStoreLocationRepository storeLocationRepo;
    private final DesignerServiceRepository serviceRepo;
    private final JsonMapper jsonMapper;

    public DemoDesignerAccountsRunner(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            DesignerProfileService designerProfiles,
            DesignerProfileRepository profileRepo,
            DesignerStoreLocationRepository storeLocationRepo,
            DesignerServiceRepository serviceRepo,
            JsonMapper jsonMapper) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.designerProfiles = designerProfiles;
        this.profileRepo = profileRepo;
        this.storeLocationRepo = storeLocationRepo;
        this.serviceRepo = serviceRepo;
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void run(ApplicationArguments args) {
        Instant now = Instant.now();
        int created = 0;
        for (DemoAccount account : ACCOUNTS) {
            UserEntity user = users.findByEmail(account.email()).orElse(null);
            if (user == null) {
                user = new UserEntity(account.name(), account.email(), account.username(),
                        passwordEncoder.encode(DEMO_PASSWORD), now, UserRole.PERSONAL_STYLIST);
                user.assignDesignerCode(
                        PublicIdGenerator.generateUniqueCode("ZFD", users::existsByDesignerCode), now);
                user.verifyEmail(now);
                user = users.saveAndFlush(user);
                created++;
            }
            designerProfiles.ensureDevelopmentProfile(user);
            enrichProfileIfDefault(user, account, now);
        }
        log.info("Demo stylist seed complete; created {} of {} accounts.", created, ACCOUNTS.size());
    }

    private void enrichProfileIfDefault(UserEntity user, DemoAccount account, Instant now) {
        DesignerProfileEntity profile = profileRepo.findById(user.getId()).orElse(null);
        if (profile == null) return;

        boolean isGenericDefault = !StringUtils.hasText(profile.getProfileImagePath())
                || "Fashion Designer".equals(profile.getTitle())
                || "Designer".equals(profile.getTitle())
                || "Personal Fashion Stylist".equals(profile.getTitle())
                || "[\"Fashion Styling\"]".equals(profile.getSpecializationsJson());
        if (isGenericDefault) {
            try {
                String specsJson = jsonMapper.writeValueAsString(account.specializations());
                profile.seedDevelopmentMetadata(
                        account.title(),
                        account.city(),
                        account.experience(),
                        account.bio(),
                        specsJson,
                        specsJson,
                        account.startingPrice(),
                        account.imagePath(),
                        now);
                profileRepo.save(profile);
            } catch (Exception ex) {
                log.warn("Could not enrich dev stylist profile {}: {}", account.email(), ex.getMessage());
            }
        }

        if (storeLocationRepo.findAllByUserIdOrderByCreatedAtAsc(user.getId()).isEmpty()) {
            storeLocationRepo.save(new DesignerStoreLocationEntity(
                    user.getId(),
                    account.mallName().toLowerCase().replaceAll("[^a-z0-9]+", "-"),
                    account.mallName(),
                    account.mallAddress(),
                    account.city(),
                    45,
                    "Partner Brand Stores",
                    now));
        }

        if (serviceRepo.findAllByDesignerIdAndActiveTrueOrderByCreatedAtDesc(user.getId()).isEmpty()) {
            serviceRepo.save(new DesignerServiceEntity(
                    user.getId(),
                    "Personal Styling Session",
                    "personal-styling",
                    "Personal Styling",
                    "One-on-one in-mall or brand store styling consultation tailored to your occasion and budget.",
                    account.startingPrice(),
                    120,
                    true));
            serviceRepo.save(new DesignerServiceEntity(
                    user.getId(),
                    "Occasion & Wardrobe Edit",
                    "festive",
                    "Festive & Occasion",
                    "Curated outfit selection, pairing, and accessory coordination for celebrations and events.",
                    account.startingPrice().add(new BigDecimal("500.00")),
                    180,
                    true));
        }
    }

    private record DemoAccount(
            String name,
            String email,
            String username,
            String title,
            String city,
            String experience,
            BigDecimal startingPrice,
            String imagePath,
            List<String> specializations,
            String bio,
            String mallName,
            String mallAddress) {}
}
