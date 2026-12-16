package com.zorevi.designer.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerResponse;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerDetailResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicServiceResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicReviewResponse;
import com.zorevi.dashboard.entity.BookingReviewEntity;
import com.zorevi.dashboard.repository.BookingReviewRepository;
import com.zorevi.profile.image.service.ProfileImageService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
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
    private final DesignerProfilePhotoStorage profilePhotos;
    private final ProfileImageService profileImages;

    @Autowired
    public PublicDesignerService(DesignerProfileRepository profiles, UserRepository users,
            DesignerServiceRepository services, BookingReviewRepository reviews, JsonMapper mapper,
            DesignerProfilePhotoStorage profilePhotos, ProfileImageService profileImages) {
        this.profiles = profiles;
        this.users = users;
        this.services = services;
        this.reviews = reviews;
        this.mapper = mapper;
        this.profilePhotos = profilePhotos;
        this.profileImages = profileImages;
    }

    PublicDesignerService(DesignerProfileRepository profiles, UserRepository users,
            DesignerServiceRepository services, BookingReviewRepository reviews, JsonMapper mapper,
            DesignerProfilePhotoStorage profilePhotos) {
        this(profiles, users, services, reviews, mapper, profilePhotos, null);
    }

    PublicDesignerService(DesignerProfileRepository profiles, UserRepository users,
            DesignerServiceRepository services, BookingReviewRepository reviews, JsonMapper mapper) {
        this(profiles, users, services, reviews, mapper, new DesignerProfilePhotoStorage("./data/designer-applications"), null);
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<PublicDesignerResponse> list(String city) {
        List<DesignerProfileEntity> matchingProfiles = profiles.findAllByActiveTrueOrderByDisplayNameAsc().stream()
                .filter(profile -> !StringUtils.hasText(city)
                        || (profile.getCity() != null && profile.getCity().equalsIgnoreCase(city.trim())))
                .toList();
        if (matchingProfiles.isEmpty()) {
            return List.of();
        }

        List<UUID> candidateIds = matchingProfiles.stream()
                .map(DesignerProfileEntity::getUserId)
                .toList();
        Map<UUID, String> designerCodesById = new HashMap<>();
        for (UserRepository.PublicDesignerIdentity identity : users.findPublicDesignerIdentities(candidateIds, UserRole.PERSONAL_STYLIST)) {
            designerCodesById.put(identity.getId(), identity.getDesignerCode());
        }
        if (designerCodesById.isEmpty()) {
            return List.of();
        }

        List<DesignerProfileEntity> verifiedProfiles = matchingProfiles.stream()
                .filter(profile -> designerCodesById.containsKey(profile.getUserId()))
                .toList();
        Map<UUID, BookingReviewRepository.PublicReviewStats> reviewStatsByDesignerId = reviews
                .findPublicStatsByDesignerIdIn(designerCodesById.keySet())
                .stream()
                .collect(Collectors.toMap(
                        BookingReviewRepository.PublicReviewStats::getDesignerId,
                        Function.identity(),
                        (first, second) -> first));

        Map<UUID, String> centralImageUrls = profileImages != null
                ? profileImages.publicUrls(designerCodesById.keySet())
                : Map.of();

        return verifiedProfiles.stream()
                .map(profile -> {
                    BookingReviewRepository.PublicReviewStats stats = reviewStatsByDesignerId.get(profile.getUserId());
                    double avg = stats != null && stats.getAverageRating() != null ? roundRating(stats.getAverageRating()) : 0.0;
                    long count = stats != null && stats.getReviewCount() != null ? stats.getReviewCount() : 0L;
                    String imageUrl = centralImageUrls.get(profile.getUserId());
                    if (imageUrl == null) {
                        imageUrl = profilePhotos.existingPublicUrl(profile.getUserId(), profile.getProfileImagePath());
                    }
                    return designerResponse(profile, designerCodesById.get(profile.getUserId()), imageUrl, avg, count);
                })
                .toList();
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public PublicDesignerDetailResponse get(UUID userId) {
        DesignerProfileEntity profile = profiles.findById(userId).filter(DesignerProfileEntity::isActive)
                .filter(candidate -> users.findById(candidate.getUserId()).map(user -> user.getRoles().contains(UserRole.PERSONAL_STYLIST)).orElse(false))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        List<PublicReviewResponse> publicReviews = publicReviews(userId);
        double averageRating = roundRating(publicReviews.stream().mapToInt(PublicReviewResponse::rating).average().orElse(0));
        String imageUrl = profileImages != null ? profileImages.publicUrl(userId) : null;
        if (imageUrl == null) {
            imageUrl = profilePhotos.existingPublicUrl(profile.getUserId(), profile.getProfileImagePath());
        }
        PublicDesignerResponse designer = designerResponse(profile, designerCode(profile.getUserId()), imageUrl, averageRating, publicReviews.size());
        List<PublicServiceResponse> publicServices = services.findAllByDesignerIdAndActiveTrueOrderByCreatedAtDesc(userId)
                .stream().map(this::serviceResponse).toList();
        return new PublicDesignerDetailResponse(designer, publicServices, publicReviews, designer.averageRating());
    }

    private PublicDesignerResponse designerResponse(DesignerProfileEntity profile, String code, String imageUrl, double averageRating, long reviewCount) {
        return new PublicDesignerResponse(profile.getUserId(), code,
                profile.getDisplayName(), profile.getTitle(), profile.getCity(), profile.getExperience(),
                profile.getBio(), read(profile.getSpecializationsJson(), LIST_TYPE), profile.getStartingPrice(),
                imageUrl,
                read(profile.getSocialAccountsJson(), MAP_TYPE),
                averageRating, reviewCount);
    }

    private List<PublicReviewResponse> publicReviews(UUID designerId) {
        List<BookingReviewEntity> published = reviews.findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(designerId, "PUBLISHED");
        if (published.isEmpty()) {
            return List.of();
        }
        List<UUID> customerIds = published.stream()
                .map(BookingReviewEntity::getCustomerId)
                .distinct()
                .toList();
        Map<UUID, String> customerNamesById = new HashMap<>();
        for (UserEntity customer : users.findAllById(customerIds)) {
            customerNamesById.put(customer.getId(), customer.getFullName());
        }
        return published.stream()
                .map(review -> new PublicReviewResponse(review.getId(), review.getCustomerId(),
                        customerNamesById.getOrDefault(review.getCustomerId(), "Customer"),
                        review.getRating(), review.getComment(), review.getDesignerResponse(), review.getCreatedAt()))
                .toList();
    }

    private static double roundRating(double value) {
        return Math.round(value * 10.0) / 10.0;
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
        catch (Exception exception) { throw new IllegalStateException("Could not read public personal stylist profile data.", exception); }
    }
}
