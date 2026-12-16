package com.zorevi.designer.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.Instant;
import com.fasterxml.jackson.annotation.JsonProperty;

public final class PublicDesignerDtos {
    private PublicDesignerDtos() {}

    public record PublicDesignerResponse(UUID id, String designerCode, String name, String title,
            String city, String experience, String bio, List<String> specializations,
            BigDecimal startingPrice, String profileImagePath, Map<String, String> socialAccounts,
            double averageRating, long reviewCount) {
        @JsonProperty("personalStylistCode")
        public String personalStylistCode() {
            return designerCode;
        }
    }
    public record PublicServiceResponse(UUID id, String name, String categoryName, String description,
            BigDecimal price, int durationMinutes) {}
    public record PublicReviewResponse(UUID id, UUID customerId, String customerName, int rating, String comment,
            String designerResponse, Instant createdAt) {
        @JsonProperty("personalStylistResponse")
        public String personalStylistResponse() {
            return designerResponse;
        }

        public PublicReviewResponse(UUID id, String customerName, int rating, String comment,
                String designerResponse, Instant createdAt) {
            this(id, null, customerName, rating, comment, designerResponse, createdAt);
        }
    }
    public record PublicDesignerDetailResponse(PublicDesignerResponse designer, List<PublicServiceResponse> services,
            List<PublicReviewResponse> reviews, double averageRating) {}
}
