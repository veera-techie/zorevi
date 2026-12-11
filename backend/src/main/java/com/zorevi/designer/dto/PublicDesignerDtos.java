package com.zorevi.designer.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class PublicDesignerDtos {
    private PublicDesignerDtos() {}

    public record PublicDesignerResponse(
            UUID id,
            String designerCode,
            String name,
            String title,
            String city,
            String experience,
            String bio,
            List<String> specializations,
            BigDecimal startingPrice,
            String profileImagePath,
            Map<String, String> socialAccounts,
            double averageRating,
            long reviewCount,
            boolean available,
            int sessionDurationMinutes,
            List<String> meetingLocations) {}

    public record PublicServiceResponse(
            UUID id,
            String name,
            String categoryName,
            String description,
            BigDecimal price,
            int durationMinutes) {}

    public record PublicReviewResponse(
            UUID id,
            String customerName,
            int rating,
            String comment,
            String designerResponse,
            Instant createdAt) {}

    public record PublicDesignerDetailResponse(
            PublicDesignerResponse designer,
            List<PublicServiceResponse> services,
            List<PublicReviewResponse> reviews,
            double averageRating) {}
}
