package com.zorevi.designer.service;

import java.util.List;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import com.zorevi.booking.entity.DesignerAvailabilitySettingsEntity;
import com.zorevi.booking.entity.DesignerWeeklyAvailabilityEntity;
import com.zorevi.booking.repository.DesignerAvailabilitySettingsRepository;
import com.zorevi.booking.repository.DesignerWeeklyAvailabilityRepository;
import com.zorevi.dashboard.repository.BookingReviewRepository;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerDetailResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicReviewResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicServiceResponse;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.entity.DesignerStoreLocationEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.designer.repository.DesignerStoreLocationRepository;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class PublicDesignerService {
    private static final TypeReference<List<String>> LIST_TYPE = new TypeReference<>() {};
    private static final TypeReference<Map<String, String>> MAP_TYPE = new TypeReference<>() {};
    private final DesignerProfileRepository profiles;
    private final UserRepository users;
    private final JsonMapper mapper;
    private final DesignerServiceRepository services;
    private final BookingReviewRepository reviews;
    private final DesignerAvailabilitySettingsRepository availabilitySettings;
    private final DesignerWeeklyAvailabilityRepository weeklyAvailability;
    private final DesignerStoreLocationRepository storeLocations;

    public PublicDesignerService(
            DesignerProfileRepository profiles,
            UserRepository users,
            DesignerServiceRepository services,
            BookingReviewRepository reviews,
            DesignerAvailabilitySettingsRepository availabilitySettings,
            DesignerWeeklyAvailabilityRepository weeklyAvailability,
            DesignerStoreLocationRepository storeLocations,
            JsonMapper mapper) {
        this.profiles = profiles;
        this.users = users;
        this.services = services;
        this.reviews = reviews;
        this.availabilitySettings = availabilitySettings;
        this.weeklyAvailability = weeklyAvailability;
        this.storeLocations = storeLocations;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<PublicDesignerResponse> list(String city) {
        List<DesignerProfileEntity> activeProfiles = StringUtils.hasText(city)
                ? profiles.findAllByActiveTrueAndCityIgnoreCaseOrderByDisplayNameAsc(city.trim())
                : profiles.findAllByActiveTrueOrderByDisplayNameAsc();
        if (activeProfiles.isEmpty()) return List.of();

        List<UUID> profileIds = activeProfiles.stream().map(DesignerProfileEntity::getUserId).toList();
        Map<UUID, String> designerCodes = new HashMap<>();
        users.findPublicDesignerIdentities(profileIds, UserRole.DESIGNER)
                .forEach(identity -> designerCodes.put(identity.getId(), identity.getDesignerCode()));
        List<DesignerProfileEntity> designerProfiles = activeProfiles.stream()
                .filter(profile -> designerCodes.containsKey(profile.getUserId()))
                .toList();
        if (designerProfiles.isEmpty()) return List.of();

        List<UUID> designerIds = designerProfiles.stream().map(DesignerProfileEntity::getUserId).toList();
        Map<UUID, BookingReviewRepository.PublicReviewStats> reviewStats = reviews
                .findPublicStatsByDesignerIdIn(designerIds).stream()
                .collect(Collectors.toMap(BookingReviewRepository.PublicReviewStats::getDesignerId, stats -> stats));
        Map<UUID, Integer> durations = services.findActiveDurationsByDesignerIdIn(designerIds).stream()
                .collect(Collectors.toMap(DesignerServiceRepository.ActiveServiceDuration::getDesignerId,
                        DesignerServiceRepository.ActiveServiceDuration::getDurationMinutes));
        Map<UUID, DesignerAvailabilitySettingsEntity> availabilityByDesigner =
                availabilitySettings.findAllById(designerIds).stream()
                        .collect(Collectors.toMap(DesignerAvailabilitySettingsEntity::getDesignerId, settings -> settings));
        Map<UUID, List<DesignerWeeklyAvailabilityEntity>> schedulesByDesigner =
                weeklyAvailability.findAllByDesignerIdInOrderByDesignerIdAscDayOfWeekAsc(designerIds).stream()
                        .collect(Collectors.groupingBy(DesignerWeeklyAvailabilityEntity::getDesignerId));
        Map<UUID, List<DesignerStoreLocationEntity>> locationsByDesigner =
                storeLocations.findAllByUserIdInOrderByCreatedAtAsc(designerIds).stream()
                        .collect(Collectors.groupingBy(DesignerStoreLocationEntity::getUserId));

        return designerProfiles.stream().map(profile -> {
            UUID designerId = profile.getUserId();
            BookingReviewRepository.PublicReviewStats stats = reviewStats.get(designerId);
            List<DesignerWeeklyAvailabilityEntity> weekly = schedulesByDesigner.getOrDefault(designerId, List.of());
            DesignerAvailabilitySettingsEntity settings = availabilityByDesigner.get(designerId);
            boolean onVacation = settings != null && settings.isVacationMode();
            boolean hasOpenSchedule = weekly.isEmpty()
                    || weekly.stream().anyMatch(DesignerWeeklyAvailabilityEntity::isEnabled);
            List<String> locations = locationsByDesigner.getOrDefault(designerId, List.of()).stream()
                    .map(DesignerStoreLocationEntity::getMallName)
                    .filter(StringUtils::hasText)
                    .distinct()
                    .toList();

            return listingResponse(
                    profile,
                    designerCodes.get(designerId),
                    stats == null || stats.getAverageRating() == null ? 0 : stats.getAverageRating(),
                    stats == null ? 0 : stats.getReviewCount(),
                    !onVacation && hasOpenSchedule,
                    durations.getOrDefault(designerId, 120),
                    locations);
        }).toList();
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public PublicDesignerDetailResponse get(UUID userId) {
        DesignerProfileEntity profile = profiles.findById(userId).filter(DesignerProfileEntity::isActive)
                .filter(candidate -> users.findById(candidate.getUserId()).map(user -> user.getRoles().contains(UserRole.DESIGNER)).orElse(false))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        List<PublicReviewResponse> publicReviews = publicReviews(userId);
        List<DesignerServiceEntity> activeServices = services.findAllByDesignerIdAndActiveTrueOrderByCreatedAtDesc(userId);
        PublicDesignerResponse designer = designerResponse(profile, publicReviews, activeServices);
        List<PublicServiceResponse> publicServices = activeServices.stream().map(this::serviceResponse).toList();
        return new PublicDesignerDetailResponse(designer, publicServices, publicReviews, designer.averageRating());
    }

    private PublicDesignerResponse designerResponse(
            DesignerProfileEntity profile,
            List<PublicReviewResponse> publicReviews,
            List<DesignerServiceEntity> activeServices) {
        UUID userId = profile.getUserId();
        double averageRating = publicReviews.stream().mapToInt(PublicReviewResponse::rating).average().orElse(0);
        boolean onVacation = availabilitySettings.findById(userId)
                .map(DesignerAvailabilitySettingsEntity::isVacationMode).orElse(false);
        List<DesignerWeeklyAvailabilityEntity> weekly = weeklyAvailability.findAllByDesignerIdOrderByDayOfWeekAsc(userId);
        boolean hasOpenSchedule = weekly.isEmpty() || weekly.stream().anyMatch(DesignerWeeklyAvailabilityEntity::isEnabled);
        boolean available = !onVacation && hasOpenSchedule;

        int durationMinutes = activeServices.stream()
                .mapToInt(DesignerServiceEntity::getDurationMinutes)
                .min()
                .orElse(120);

        List<String> locations = storeLocations.findAllByUserIdOrderByCreatedAtAsc(userId).stream()
                .map(DesignerStoreLocationEntity::getMallName)
                .filter(StringUtils::hasText)
                .distinct()
                .toList();

        return listingResponse(profile, designerCode(userId), averageRating, publicReviews.size(), available,
                durationMinutes, locations);
    }

    private PublicDesignerResponse listingResponse(
            DesignerProfileEntity profile,
            String designerCode,
            double averageRating,
            long reviewCount,
            boolean available,
            int durationMinutes,
            List<String> locations) {
        return new PublicDesignerResponse(
                profile.getUserId(),
                designerCode,
                profile.getDisplayName(),
                profile.getTitle(),
                profile.getCity(),
                profile.getExperience(),
                profile.getBio(),
                read(profile.getSpecializationsJson(), LIST_TYPE),
                profile.getStartingPrice(),
                profile.getProfileImagePath(),
                read(profile.getSocialAccountsJson(), MAP_TYPE),
                averageRating,
                reviewCount,
                available,
                durationMinutes,
                locations.isEmpty() ? List.of("Shopping Malls", "Partner Brand Stores") : locations);
    }

    private List<PublicReviewResponse> publicReviews(UUID designerId) {
        return reviews.findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(designerId, "PUBLISHED")
                .stream().map(review -> new PublicReviewResponse(review.getId(),
                        users.findById(review.getCustomerId()).map(user -> user.getFullName()).orElse("Customer"),
                        review.getRating(), review.getComment(), review.getDesignerResponse(), review.getCreatedAt())).toList();
    }

    private String designerCode(UUID userId) {
        return users.findById(userId).map(user -> user.getDesignerCode()).orElse(null);
    }

    private PublicServiceResponse serviceResponse(DesignerServiceEntity service) {
        return new PublicServiceResponse(service.getId(), service.getName(), service.getCategoryName(),
                service.getDescription(), service.getPrice(), service.getDurationMinutes());
    }

    private <T> T read(String value, TypeReference<T> type) {
        try { return mapper.readValue(value, type); }
        catch (Exception exception) { throw new IllegalStateException("Could not read public stylist profile data.", exception); }
    }
}
