package com.zorevi.designer.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.Instant;

public final class PublicDesignerDtos {
    private PublicDesignerDtos() {}

    public record PublicDesignerResponse(UUID id, String designerCode, String name, String title,
            String city, String experience, String bio, List<String> specializations,
            BigDecimal startingPrice, String profileImagePath, Map<String, String> socialAccounts,
            double averageRating, long reviewCount) {}
    public record PublicServiceResponse(UUID id, String name, String categoryName, String description,
            BigDecimal price, int durationMinutes) {}
    public record PublicReviewResponse(UUID id, UUID customerId, String customerName, int rating, String comment,
            String designerResponse, Instant createdAt) {
        public PublicReviewResponse(UUID id, String customerName, int rating, String comment,
                String designerResponse, Instant createdAt) {
            this(id, null, customerName, rating, comment, designerResponse, createdAt);
        }
    }
    public record PublicDesignerDetailResponse(PublicDesignerResponse designer, List<PublicServiceResponse> services,
            List<PublicReviewResponse> reviews, double averageRating) {}
}
