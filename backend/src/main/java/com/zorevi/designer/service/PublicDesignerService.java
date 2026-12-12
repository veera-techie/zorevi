package com.zorevi.designer.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerResponse;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerDetailResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicServiceResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicReviewResponse;
import com.zorevi.dashboard.repository.BookingReviewRepository;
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

    public PublicDesignerService(DesignerProfileRepository profiles, UserRepository users, DesignerServiceRepository services, BookingReviewRepository reviews, JsonMapper mapper) {
        this.profiles = profiles;
        this.users = users;
        this.services = services;
        this.reviews = reviews;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<PublicDesignerResponse> list(String city) {
        return profiles.findAllByActiveTrueOrderByDisplayNameAsc().stream()
                .filter(profile -> !StringUtils.hasText(city) || profile.getCity().equalsIgnoreCase(city.trim()))
                .filter(profile -> users.findById(profile.getUserId())
                        .map(user -> user.getRoles().contains(UserRole.DESIGNER)).orElse(false))
                .map(profile -> designerResponse(profile, publicReviews(profile.getUserId())))
                .toList();
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public PublicDesignerDetailResponse get(UUID userId) {
        DesignerProfileEntity profile = profiles.findById(userId).filter(DesignerProfileEntity::isActive)
                .filter(candidate -> users.findById(candidate.getUserId()).map(user -> user.getRoles().contains(UserRole.DESIGNER)).orElse(false))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Designer profile not found."));
        List<PublicReviewResponse> publicReviews = publicReviews(userId);
        PublicDesignerResponse designer = designerResponse(profile, publicReviews);
        List<PublicServiceResponse> publicServices = services.findAllByDesignerIdAndActiveTrueOrderByCreatedAtDesc(userId)
                .stream().map(this::serviceResponse).toList();
        return new PublicDesignerDetailResponse(designer, publicServices, publicReviews, designer.averageRating());
    }

    private PublicDesignerResponse designerResponse(DesignerProfileEntity profile, List<PublicReviewResponse> publicReviews) {
        double averageRating = publicReviews.stream().mapToInt(PublicReviewResponse::rating).average().orElse(0);
        return new PublicDesignerResponse(profile.getUserId(), designerCode(profile.getUserId()),
                profile.getDisplayName(), profile.getTitle(), profile.getCity(), profile.getExperience(),
                profile.getBio(), read(profile.getSpecializationsJson(), LIST_TYPE), profile.getStartingPrice(),
                DesignerProfilePhotoStorage.publicUrl(profile.getUserId(), profile.getProfileImagePath()),
                read(profile.getSocialAccountsJson(), MAP_TYPE),
                averageRating, publicReviews.size());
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
        catch (Exception exception) { throw new IllegalStateException("Could not read public designer profile data.", exception); }
    }
}
