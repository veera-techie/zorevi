package com.zorevi.booking.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class BookingDtos {
    private BookingDtos() {}

    public record CreateBookingRequest(
            @JsonAlias("personalStylistId") @Size(max = 36) String designerId,
            @JsonAlias("personalStylistCode") @Size(max = 64) String designerCode,
            @Size(max = 36) String serviceId,
            @Size(max = 180) String serviceName,
            @NotNull LocalDate date,
            @NotBlank @Size(max = 32) String time,
            @Size(max = 160) String occasion,
            @NotBlank @Size(max = 80) String meetingType,
            @Size(max = 80) String hubKey,
            @Size(max = 500) String meetingLocation,
            @Size(max = 1000) String meetingAddress,
            @Size(max = 300) String meetingPoint,
            @Size(max = 120) String shoppingBudget,
            @Size(max = 2000) String notes,
            @Size(max = 36) String bookingGroupId) {

        public CreateBookingRequest(String designerId, String designerCode, String serviceId, String serviceName,
                LocalDate date, String time, String occasion, String meetingType, String hubKey,
                String meetingLocation, String meetingAddress, String meetingPoint, String shoppingBudget, String notes) {
            this(designerId, designerCode, serviceId, serviceName, date, time, occasion, meetingType, hubKey,
                    meetingLocation, meetingAddress, meetingPoint, shoppingBudget, notes, null);
        }
    }

    public record CreateGroupBookingRequest(
            @JsonAlias("personalStylistIds") @NotEmpty @Size(min = 1, max = 5) List<@NotBlank String> designerIds,
            @Size(max = 180) String serviceName,
            @NotNull LocalDate date,
            @NotBlank @Size(max = 32) String time,
            @Size(max = 160) String occasion,
            @NotBlank @Size(max = 80) String meetingType,
            @Size(max = 80) String hubKey,
            @Size(max = 500) String meetingLocation,
            @Size(max = 1000) String meetingAddress,
            @Size(max = 300) String meetingPoint,
            @Size(max = 120) String shoppingBudget,
            @Size(max = 2000) String notes) {}

    public record DeclineRequest(@NotBlank @Size(max = 500) String reason) {}

    public record ProposeSlotRequest(
            @NotNull LocalDate date,
            @NotBlank @Size(max = 32) String time,
            @Size(max = 1000) String note) {}

    public record CancelRequest(
            @Size(max = 500) String reason,
            @Size(max = 16) String refundMethod,
            @Size(max = 120) String idempotencyKey,
            Boolean emergencyRequest) {
        public CancelRequest(String reason) {
            this(reason, "BANK", null, false);
        }
    }

    public record RescheduleRequest(
            @NotNull LocalDate date,
            @NotBlank @Size(max = 32) String time,
            @Size(max = 1000) String note) {}

    public record RescheduleDecisionRequest(
            boolean approve,
            @Size(max = 1000) String note) {}

    public record NoShowReportRequest(@Size(max = 1000) String note) {}

    public record ReassignmentChoiceRequest(
            @NotBlank String choice,
            @JsonAlias("targetPersonalStylistId") @Size(max = 36) String targetDesignerId,
            @Size(max = 500) String reason,
            @Size(max = 120) String idempotencyKey,
            @Size(max = 16) String refundMethod) {}

    public record ConfiguredTierSummary(int minHoursBeforeAppointment, Integer maxHoursBeforeAppointment,
            BigDecimal refundPercent, String label) {}

    public record CancellationEligibilityResponse(
            String bookingReference,
            String status,
            String paymentStatus,
            boolean cancellable,
            boolean withinGracePeriod,
            boolean within24HoursOfAppointment,
            Instant advancePaidAt,
            Instant cancellationGraceDeadline,
            Instant serverNow,
            long graceSecondsRemaining,
            BigDecimal verifiedPaidAmount,
            BigDecimal expectedRefundAmount,
            BigDecimal refundPercentage,
            String policyRuleCode,
            String policyMessage,
            boolean requiresAdminReview,
            List<ConfiguredTierSummary> configuredTiers) {}

    public record ReassignmentOptionResponse(
            UUID designerId,
            String designerCode,
            String displayName,
            String city,
            BigDecimal startingPrice,
            BigDecimal rating,
            int reviewCount,
            List<String> specialties,
            boolean availableForSlot,
            boolean lastMinuteSlotOffer) {
        @JsonProperty("personalStylistId") public UUID personalStylistId() { return designerId; }
        @JsonProperty("personalStylistCode") public String personalStylistCode() { return designerCode; }
    }

    public record BookingResponse(
            UUID recordId,
            String id,
            UUID customerId,
            UUID designerId,
            String designerCode,
            String customerName,
            String customerEmail,
            String designerName,
            String service,
            String occasion,
            List<String> services,
            String date,
            String time,
            String startTime,
            String endTime,
            String proposedDate,
            String proposedTime,
            int duration,
            int durationMinutes,
            BigDecimal designerFee,
            BigDecimal advanceAmount,
            BigDecimal remainingAmount,
            BigDecimal paidAdvanceAmount,
            BigDecimal paidBalanceAmount,
            BigDecimal totalPaid,
            String meetingType,
            String meetingLocation,
            String meetingAddress,
            String meetingPoint,
            String hubKey,
            String shoppingBudget,
            String notes,
            String status,
            String paymentStatus,
            String declineReason,
            String designerNote,
            boolean slotReserved,
            Instant createdAt,
            Instant updatedAt,
            UUID bookingGroupId,
            Instant advancePaidAt,
            Instant cancellationGraceDeadline,
            boolean withinGracePeriod,
            long graceSecondsRemaining,
            Instant cancelledAt,
            String cancellationType,
            String cancellationReason,
            String refundStatus,
            String rescheduleStatus,
            String rescheduleRequestedDate,
            String rescheduleRequestedTime,
            String rescheduleNote,
            boolean freeRescheduleUsed,
            Instant checkedInAt,
            Instant noShowReportedAt,
            Instant noShowGraceDeadline,
            String noShowStatus,
            boolean reassignmentOffered,
            String reassignedFromReference,
            Instant reservationExpiresAt,
            BigDecimal cancellationPolicyPercent,
            String escrowStatus,
            Instant serverNow) {
        @JsonProperty("personalStylistId") public UUID personalStylistId() { return designerId; }
        @JsonProperty("personalStylistCode") public String personalStylistCode() { return designerCode; }
        @JsonProperty("personalStylistName") public String personalStylistName() { return designerName; }
        @JsonProperty("personalStylistFee") public BigDecimal personalStylistFee() { return designerFee; }
        @JsonProperty("personalStylistNote") public String personalStylistNote() { return designerNote; }
    }

    public record HistoryResponse(
            UUID id,
            UUID actorId,
            String actorRole,
            String action,
            String previousStatus,
            String newStatus,
            String reason,
            String previousDate,
            String previousStartTime,
            String previousEndTime,
            String proposedDate,
            String proposedStartTime,
            String proposedEndTime,
            Instant createdAt) {
        @JsonProperty("personalStylistRole")
        public String personalStylistRole() {
            return "DESIGNER".equals(actorRole) ? "PERSONAL_STYLIST" : actorRole;
        }

        public String actorRole() {
            return "PERSONAL_STYLIST".equals(actorRole) ? "DESIGNER" : actorRole;
        }
    }

    public record SlotResponse(String startTime, String endTime, int durationMinutes) {}
}
