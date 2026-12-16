package com.zorevi.designer.service;

import java.math.BigDecimal;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import com.zorevi.booking.service.DesignerAvailabilityService;
import com.zorevi.designer.dto.DesignerProfileDtos.ProfileResponse;
import com.zorevi.designer.dto.DesignerProfileDtos.UpdateProfileRequest;
import com.zorevi.designer.entity.DesignerApplicationEntity;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.profile.image.service.ProfileImageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class DesignerProfileService {
    private static final Logger LOGGER = LoggerFactory.getLogger(DesignerProfileService.class);
    private static final BigDecimal DEFAULT_DEVELOPMENT_STARTING_PRICE = new BigDecimal("999.00");
    private static final TypeReference<List<String>> STRINGS_TYPE = new TypeReference<>() {};
    private static final TypeReference<Map<String, String>> SOCIALS_TYPE = new TypeReference<>() {};
    private static final Set<String> SOCIAL_PLATFORMS = Set.of("instagram", "youtube", "facebook", "pinterest");

    private final DesignerProfileRepository profiles;
    private final JsonMapper jsonMapper;
    private final DesignerAvailabilityService availability;
    private final DesignerProfilePhotoStorage profilePhotos;
    private final ProfileImageService profileImages;

    @Autowired
    public DesignerProfileService(DesignerProfileRepository profiles, JsonMapper jsonMapper,
            DesignerAvailabilityService availability, DesignerProfilePhotoStorage profilePhotos,
            ProfileImageService profileImages) {
        this.profiles = profiles;
        this.jsonMapper = jsonMapper;
        this.availability = availability;
        this.profilePhotos = profilePhotos;
        this.profileImages = profileImages;
    }

    DesignerProfileService(DesignerProfileRepository profiles, JsonMapper jsonMapper,
            DesignerAvailabilityService availability) {
        this(profiles, jsonMapper, availability, new DesignerProfilePhotoStorage("./data/designer-applications"), null);
    }

    DesignerProfileService(DesignerProfileRepository profiles, JsonMapper jsonMapper,
            DesignerAvailabilityService availability, DesignerProfilePhotoStorage profilePhotos) {
        this(profiles, jsonMapper, availability, profilePhotos, null);
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public ProfileResponse get(UserEntity user) {
        requireDesigner(user);
        DesignerProfileEntity profile = profiles.findById(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        return toResponse(user, profile);
    }

    @Transactional(transactionManager = "transactionManager")
    public ProfileResponse update(UserEntity user, UpdateProfileRequest request) {
        requireDesigner(user);
        DesignerProfileEntity profile = profiles.findById(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        Map<String, String> socials = normalizeSocialAccounts(request.socialAccounts());
        profile.update(request.displayName().trim(), request.title().trim(), request.phone().trim(),
                request.address().trim(), request.city().trim(), clean(request.serviceRadius()), request.experience().trim(),
                clean(request.bio()), writeJson(request.skills().stream().map(String::trim).distinct().toList()),
                writeJson(request.specializations().stream().map(String::trim).distinct().toList()),
                request.startingPrice(), clean(request.portfolioLink()), writeJson(socials), Instant.now());
        return toResponse(user, profiles.save(profile));
    }

    @Transactional(transactionManager = "transactionManager")
    public ProfileResponse uploadProfilePhoto(UserEntity user, MultipartFile upload) throws IOException {
        requireDesigner(user);
        DesignerProfileEntity profile = profiles.findById(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        String oldPath = profile.getProfileImagePath();
        if (profileImages != null) {
            profileImages.upload(user, user.getId(), upload);
            profile.updateProfileImagePath(null, Instant.now());
            profiles.saveAndFlush(profile);
            deletePhotoAfterCommit(user.getId(), oldPath);
            return toResponse(user, profile);
        }
        String newPath = profilePhotos.save(user.getId(), upload);
        profile.updateProfileImagePath(newPath, Instant.now());
        profiles.saveAndFlush(profile);
        replacePhotoAfterCommit(user.getId(), oldPath, newPath);
        return toResponse(user, profile);
    }

    @Transactional(transactionManager = "transactionManager")
    public ProfileResponse deleteProfilePhoto(UserEntity user) {
        requireDesigner(user);
        DesignerProfileEntity profile = profiles.findById(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        String oldPath = profile.getProfileImagePath();
        if (profileImages != null) profileImages.delete(user, user.getId());
        profile.updateProfileImagePath(null, Instant.now());
        profiles.saveAndFlush(profile);
        deletePhotoAfterCommit(user.getId(), oldPath);
        return toResponse(user, profile);
    }

    /** Called from application approval inside the same database transaction. */
    @Transactional(transactionManager = "transactionManager")
    public DesignerProfileEntity createFromApprovedApplication(UserEntity user, DesignerApplicationEntity application) {
        var current = profiles.findById(user.getId());
        if (current.isPresent()) {
            if (current.get().getApplicationId().equals(application.getApplicationId())) {
                availability.ensureDefaultWeeklySchedule(user.getId());
                return current.get();
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This account already has a personal stylist profile.");
        }
        if (profiles.findByApplicationId(application.getApplicationId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This application already has a personal stylist profile.");
        }
        List<String> skills = readJson(application.getSkillsJson(), STRINGS_TYPE);
        String title = skills.isEmpty() ? "Personal Stylist" : skills.get(0);
        DesignerProfileEntity profile = profiles.save(new DesignerProfileEntity(user.getId(), application.getApplicationId(),
                application.getFullName(), title, application.getPhone(), application.getAddress(), application.getCity(),
                application.getExperience(), application.getSkillsJson(), application.getSkillsJson(),
                application.getStartingPrice(), application.getPortfolioLink(), Instant.now()));
        availability.ensureDefaultWeeklySchedule(user.getId());
        return profile;
    }

    @Transactional(transactionManager = "transactionManager")
    public void ensureDevelopmentProfile(UserEntity user) {
        if (user == null || !user.getRoles().contains(UserRole.PERSONAL_STYLIST)) return;
        DesignerProfileEntity profile = profiles.findById(user.getId()).orElse(null);
        if (profile == null) {
            Instant now = Instant.now();
            List<String> demoSkills = List.of("Fashion Styling");
            profiles.save(new DesignerProfileEntity(user.getId(), null, user.getFullName(), "Personal Stylist",
                    "", "Hyderabad", "Hyderabad", "1 year", writeJson(demoSkills), writeJson(demoSkills),
                    DEFAULT_DEVELOPMENT_STARTING_PRICE, null, now));
        } else if (profile.getStartingPrice().signum() == 0) {
            profile.updateStartingPrice(DEFAULT_DEVELOPMENT_STARTING_PRICE, Instant.now());
            profiles.save(profile);
        }
        availability.ensureDefaultWeeklySchedule(user.getId());
    }

    private void requireDesigner(UserEntity user) {
        if (user == null || !user.getRoles().contains(UserRole.PERSONAL_STYLIST)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An approved personal stylist account is required.");
        }
    }

    private Map<String, String> normalizeSocialAccounts(Map<String, String> socialAccounts) {
        if (socialAccounts == null) return Map.of();
        if (socialAccounts.size() > SOCIAL_PLATFORMS.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only Instagram, YouTube, Facebook, and Pinterest links are supported.");
        }
        return socialAccounts.entrySet().stream()
                .filter(entry -> StringUtils.hasText(entry.getKey()) && StringUtils.hasText(entry.getValue()))
                .collect(Collectors.toUnmodifiableMap(
                        entry -> entry.getKey().trim().toLowerCase(java.util.Locale.ROOT),
                        entry -> entry.getValue().trim(),
                        (first, ignored) -> first))
                .entrySet().stream()
                .peek(entry -> {
                    if (!SOCIAL_PLATFORMS.contains(entry.getKey())) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported social account: " + entry.getKey());
                    }
                })
                .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    private ProfileResponse toResponse(UserEntity user, DesignerProfileEntity profile) {
        return new ProfileResponse(user.getId(), user.getDesignerCode(), profile.getApplicationId(), profile.getDisplayName(),
                profile.getTitle(), user.getEmail(), profile.getPhone(), profile.getAddress(), profile.getCity(),
                profile.getServiceRadius(), profile.getExperience(), profile.getBio(), readJson(profile.getSkillsJson(), STRINGS_TYPE),
                readJson(profile.getSpecializationsJson(), STRINGS_TYPE), profile.getStartingPrice(), profile.getPortfolioLink(),
                readJson(profile.getSocialAccountsJson(), SOCIALS_TYPE),
                profileImages != null && profileImages.publicUrl(profile.getUserId()) != null
                        ? profileImages.publicUrl(profile.getUserId())
                        : profilePhotos.existingPublicUrl(profile.getUserId(), profile.getProfileImagePath()), profile.isActive(),
                profile.getCreatedAt(), profile.getUpdatedAt());
    }

    private void deleteManagedPhoto(UUID owner, String storageKey) {
        if (!profilePhotos.isManagedKey(storageKey, owner)) return;
        try {
            profilePhotos.delete(storageKey, owner);
        } catch (IOException exception) {
            LOGGER.error("Could not clean up replaced profile photo for designer {}.", owner, exception);
        }
    }

    private void deletePhotoAfterCommit(UUID owner, String storageKey) {
        if (!profilePhotos.isManagedKey(storageKey, owner)) return;
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            deleteManagedPhoto(owner, storageKey);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteManagedPhoto(owner, storageKey);
            }
        });
    }

    private void replacePhotoAfterCommit(UUID owner, String oldPath, String newPath) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            deleteManagedPhoto(owner, oldPath);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteManagedPhoto(owner, oldPath);
            }

            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) deleteManagedPhoto(owner, newPath);
            }
        });
    }

    private String writeJson(Object value) {
        try { return jsonMapper.writeValueAsString(value); }
        catch (JacksonException exception) { throw new IllegalStateException("Could not save personal stylist profile details.", exception); }
    }

    private <T> T readJson(String value, TypeReference<T> type) {
        try { return jsonMapper.readValue(value, type); }
        catch (JacksonException exception) { throw new IllegalStateException("Could not read personal stylist profile details.", exception); }
    }

    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
