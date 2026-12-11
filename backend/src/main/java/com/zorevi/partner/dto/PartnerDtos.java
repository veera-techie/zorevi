package com.zorevi.partner.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class PartnerDtos {
    private PartnerDtos() {}

    public record PartnerApplicationRequest(
            @NotBlank @Size(max = 40) String businessType,
            @NotBlank @Size(max = 200) String businessName,
            @NotBlank @Size(max = 160) String contactPerson,
            @NotBlank @Email @Size(max = 320) String businessEmail,
            @NotBlank @Pattern(regexp = "^[+\\d\\s()-]{7,40}$", message = "Enter a valid mobile number.") String mobileNumber,
            @NotBlank @Size(max = 160) String city,
            @NotBlank @Size(max = 1000) String businessAddress,
            @Size(max = 500) String websiteUrl,
            @Size(max = 500) String socialHandle,
            @NotBlank @Size(max = 3000) String requirements,
            @Size(max = 1000) String proposedOfferSummary,
            @Size(max = 160) String stylistTimings
    ) {}

    public record PartnerApplicationResponse(
            String applicationId,
            String businessType,
            String businessName,
            String contactPerson,
            String businessEmail,
            String mobileNumber,
            String city,
            String businessAddress,
            String websiteUrl,
            String socialHandle,
            String requirements,
            String proposedOfferSummary,
            String stylistTimings,
            List<String> attachments,
            String status,
            String reviewNote,
            Instant reviewedAt,
            Instant submittedAt,
            Instant updatedAt
    ) {}

    public record PartnerApplicationStatusResponse(
            String applicationId,
            String businessType,
            String businessName,
            String city,
            String status,
            String reviewNote,
            Instant reviewedAt,
            Instant submittedAt,
            Instant updatedAt
    ) {}

    public record PartnerReviewRequest(
            @NotBlank String decision,
            @Size(max = 1000) String note
    ) {}

    public record PartnerOfferRequest(
            @NotBlank @Size(max = 180) String partnerName,
            @NotBlank @Size(max = 40) String partnerType,
            @Size(max = 80) String hubId,
            @NotBlank @Size(max = 160) String city,
            @NotBlank @Size(max = 80) String brandLogoText,
            @Size(max = 1000) String imagePath,
            boolean stylistAvailable,
            @Size(max = 160) String stylistTimings,
            @NotBlank @Size(max = 240) String offerHeadline,
            @Size(max = 2000) String offerDescription,
            @Size(max = 64) String couponCode,
            @Size(max = 120) String discountLabel,
            boolean freeStylistSession,
            List<@NotBlank @Size(max = 120) String> applicableBrands,
            @NotNull LocalDate validFrom,
            @NotNull LocalDate validUntil,
            boolean active
    ) {}

    public record PartnerOfferResponse(
            String id,
            String partnerName,
            String partnerType,
            String hubId,
            String hubName,
            String city,
            String brandLogoText,
            String imagePath,
            boolean stylistAvailable,
            String stylistTimings,
            String offerHeadline,
            String offerDescription,
            String couponCode,
            String discountLabel,
            boolean freeStylistSession,
            List<String> applicableBrands,
            LocalDate validFrom,
            LocalDate validUntil,
            boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record NewsletterRequest(
            @NotBlank @Email @Size(max = 320) String email
    ) {}

    public record NewsletterResponse(
            String email,
            boolean alreadySubscribed,
            Instant subscribedAt
    ) {}
}
