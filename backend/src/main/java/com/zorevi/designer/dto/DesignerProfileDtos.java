package com.zorevi.designer.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public final class DesignerProfileDtos {
    private DesignerProfileDtos() {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 160) String displayName,
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 40) String phone,
            @NotBlank @Size(max = 2000) String address,
            @NotBlank @Size(max = 160) String city,
            @Size(max = 80) String serviceRadius,
            @NotBlank @Size(max = 255) String experience,
            @Size(max = 4000) String bio,
            @NotEmpty @Size(max = 50) List<@NotBlank @Size(max = 80) String> skills,
            @NotEmpty @Size(max = 50) List<@NotBlank @Size(max = 80) String> specializations,
            @DecimalMin("0.00") BigDecimal startingPrice,
            @Size(max = 2000) String portfolioLink,
            Map<@Size(max = 40) String, @Size(max = 500) String> socialAccounts) {}

    public record ProfileResponse(
            UUID userId,
            String designerCode,
            String applicationId,
            String displayName,
            String title,
            String email,
            String phone,
            String address,
            String city,
            String serviceRadius,
            String experience,
            String bio,
            List<String> skills,
            List<String> specializations,
            BigDecimal startingPrice,
            String portfolioLink,
            Map<String, String> socialAccounts,
            String profileImagePath,
            boolean active,
            Instant createdAt,
            Instant updatedAt) {
        @JsonProperty("personalStylistCode")
        public String personalStylistCode() {
            return designerCode;
        }
    }
}
