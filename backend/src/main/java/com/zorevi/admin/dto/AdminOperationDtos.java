package com.zorevi.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import com.fasterxml.jackson.annotation.JsonProperty;

public final class AdminOperationDtos {
    private AdminOperationDtos() {}

    public record AuditItem(UUID id, UUID actorId, String actorEmail, String action, String entityType,
            String entityReference, String detailsJson, Instant createdAt) {}

    public record AuditPage(List<AuditItem> items, int page, int size, long totalElements, int totalPages) {}

    public record RecordPage<T>(List<T> items, int page, int size, long totalElements, int totalPages) {}

    public record AccountStatusRequest(@NotNull Boolean enabled, @Size(max = 500) String reason) {}

    public record DesignerVisibilityRequest(@NotNull Boolean active, @Size(max = 500) String reason) {}

    public record AdminNoticeRequest(@NotBlank @Size(max = 140) String title, @NotBlank @Size(max = 1000) String message) {}

    public record AdminOperationsSummary(
            long customers,
            long designers,
            long bookings,
            long payments,
            long refunds,
            long payouts,
            long graceCancellations,
            long noShows,
            long pendingApplications,
            BigDecimal verifiedPaymentTotal) {
        @JsonProperty("personalStylists")
        public long personalStylists() { return designers; }
    }

    public record AccountBookingSummary(
            String bookingReference,
            String serviceName,
            String counterpartyName,
            String scheduledDate,
            String startTime,
            BigDecimal amount,
            String status,
            String paymentStatus) {}

    public record AccountDetailsResponse(
            UUID id,
            String name,
            String email,
            String username,
            String code,
            List<String> roles,
            boolean enabled,
            boolean emailVerified,
            Instant createdAt,
            Instant lastLoginAt,
            String phone,
            String city,
            String title,
            String experience,
            String bio,
            List<String> specializations,
            BigDecimal startingPrice,
            String avatar,
            Boolean directoryActive,
            Double rating,
            Long reviewCount,
            long totalBookings,
            long completedBookings,
            long cancelledBookings,
            BigDecimal totalFinancialAmount,
            List<AccountBookingSummary> recentBookings,
            List<AuditItem> recentAudits) {
        @JsonProperty("personalStylistCode")
        public String personalStylistCode() {
            return roles != null && roles.stream().anyMatch(role ->
                    "DESIGNER".equals(role) || "PERSONAL_STYLIST".equals(role)
                            || "DESIGNER_APPLICANT".equals(role) || "PERSONAL_STYLIST_APPLICANT".equals(role))
                    ? code : null;
        }

        @JsonProperty("personalStylistRoles")
        public List<String> personalStylistRoles() {
            return roles == null ? List.of() : roles.stream().map(role -> switch (role) {
                case "DESIGNER" -> "PERSONAL_STYLIST";
                case "DESIGNER_APPLICANT" -> "PERSONAL_STYLIST_APPLICANT";
                default -> role;
            }).toList();
        }
    }

    public record RefundCreateRequest(@NotBlank String bookingReference, @NotNull @DecimalMin("0.01") BigDecimal amount,
            @NotBlank @Size(max = 1000) String reason) {}

    public record MoneyActionRequest(@NotBlank String action, @Size(max = 180) String providerReference,
            @Size(max = 500) String failureReason) {
        public MoneyActionRequest(String action, String providerReference) {
            this(action, providerReference, null);
        }
    }

    public record RefundItem(UUID id, String bookingReference, UUID customerId, String customerName, UUID designerId,
            String designerName, BigDecimal amount, String reason, String status, String providerReference,
            String refundMethod, String policyReason, BigDecimal designerCompensation,
            BigDecimal refundPercentage, boolean gracePeriodApplied, boolean adminOverride,
            String failureReason, Instant createdAt, Instant updatedAt) {
        @JsonProperty("personalStylistId") public UUID personalStylistId() { return designerId; }
        @JsonProperty("personalStylistName") public String personalStylistName() { return designerName; }
        @JsonProperty("personalStylistCompensation") public BigDecimal personalStylistCompensation() { return designerCompensation; }
        public RefundItem(UUID id, String bookingReference, UUID customerId, String customerName, UUID designerId,
                String designerName, BigDecimal amount, String reason, String status, String providerReference,
                String refundMethod, String policyReason, BigDecimal designerCompensation,
                Instant createdAt, Instant updatedAt) {
            this(id, bookingReference, customerId, customerName, designerId, designerName, amount, reason,
                    status, providerReference, refundMethod, policyReason, designerCompensation,
                    null, false, false, null, createdAt, updatedAt);
        }
    }

    public record PayoutCreateRequest(@NotBlank String bookingReference, @NotNull @DecimalMin("0.00") BigDecimal commissionAmount) {}

    public record PayoutDetailsRequest(
            @NotBlank @Size(max = 16) String payoutMethod,
            @NotBlank @Size(max = 160) String accountHolderName,
            @Size(max = 180) String upiId,
            @Size(max = 34) String bankAccountNumber,
            @Size(max = 16) String ifscCode,
            @Size(max = 160) String bankName) {}

    public record PayoutItem(UUID id, String bookingReference, UUID designerId, String designerName, BigDecimal grossAmount,
            BigDecimal commissionAmount, BigDecimal netAmount, String status, String providerReference,
            String payoutMethod, String accountHolderName, String upiId, String bankAccountNumber,
            String ifscCode, String bankName, Instant createdAt, Instant updatedAt) {
        @JsonProperty("personalStylistId") public UUID personalStylistId() { return designerId; }
        @JsonProperty("personalStylistName") public String personalStylistName() { return designerName; }
    }

    public record NoShowVerificationRequest(
            boolean confirmNoShow,
            boolean deductCommission,
            boolean refundCustomerInstead,
            @Size(max = 1000) String note) {}

    public record AdminCancelOverrideRequest(
            @NotBlank @Size(max = 1000) String reason,
            @Size(max = 16) String refundMethod) {}

    public record GraceCancellationRecord(
            String bookingReference,
            String customerName,
            String designerName,
            String serviceName,
            BigDecimal advanceAmount,
            Instant advancePaidAt,
            Instant cancellationGraceDeadline,
            Instant cancelledAt,
            String cancellationType,
            String refundStatus,
            String paymentStatus) {
        @JsonProperty("personalStylistName") public String personalStylistName() { return designerName; }
    }

    public record NoShowRecord(
            String bookingReference,
            String customerName,
            String designerName,
            String scheduledDate,
            String startTime,
            BigDecimal advanceAmount,
            Instant checkedInAt,
            Instant noShowReportedAt,
            Instant noShowGraceDeadline,
            String noShowStatus,
            String note) {
        @JsonProperty("personalStylistName") public String personalStylistName() { return designerName; }
    }
}
