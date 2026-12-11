package com.zorevi.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class AdminOperationDtos {
    private AdminOperationDtos() {}
    public record AuditItem(UUID id, UUID actorId, String actorEmail, String action, String entityType,
            String entityReference, String detailsJson, Instant createdAt) {}
    public record AuditPage(java.util.List<AuditItem> items, int page, int size, long totalElements, int totalPages) {}
    public record RecordPage<T>(java.util.List<T> items, int page, int size, long totalElements, int totalPages) {}
    public record AccountStatusRequest(@NotNull Boolean enabled, @Size(max=500) String reason) {}
    public record RefundCreateRequest(@NotBlank String bookingReference, @NotNull @DecimalMin("0.01") BigDecimal amount,
            @NotBlank @Size(max=1000) String reason) {}
    public record MoneyActionRequest(@NotBlank String action, @Size(max=180) String providerReference) {}
    public record RefundItem(UUID id, String bookingReference, UUID customerId, String customerName, UUID designerId,
            String designerName, BigDecimal amount, String reason, String status, String providerReference,
            String refundMethod, String policyReason, BigDecimal designerCompensation,
            Instant createdAt, Instant updatedAt) {}
    public record PayoutCreateRequest(@NotBlank String bookingReference, @NotNull @DecimalMin("0.00") BigDecimal commissionAmount) {}
    public record PayoutDetailsRequest(@NotBlank @Size(max=16) String payoutMethod,
            @NotBlank @Size(max=160) String accountHolderName,
            @Size(max=180) String upiId,
            @Size(max=34) String bankAccountNumber,
            @Size(max=16) String ifscCode,
            @Size(max=160) String bankName) {}
    public record PayoutItem(UUID id, String bookingReference, UUID designerId, String designerName, BigDecimal grossAmount,
            BigDecimal commissionAmount, BigDecimal netAmount, String status, String providerReference,
            String payoutMethod, String accountHolderName, String upiId, String bankAccountNumber,
            String ifscCode, String bankName, Instant createdAt, Instant updatedAt) {}
}
