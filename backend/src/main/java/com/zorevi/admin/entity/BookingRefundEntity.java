package com.zorevi.admin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "booking_refunds")
public class BookingRefundEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "booking_id", nullable = false)
    private UUID bookingId;

    @Column(name = "booking_reference", nullable = false, length = 64)
    private String bookingReference;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    @Column(name = "personal_stylist_id", nullable = false)
    private UUID designerId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 1000)
    private String reason;

    @Column(nullable = false, length = 24)
    private String status = "REQUESTED";

    @Column(name = "refund_method", length = 16)
    private String refundMethod;

    @Column(name = "policy_reason", length = 80)
    private String policyReason;

    @Column(name = "personal_stylist_compensation", nullable = false, precision = 12, scale = 2)
    private BigDecimal designerCompensation = BigDecimal.ZERO;

    @Column(name = "idempotency_key", length = 120)
    private String idempotencyKey;

    @Column(name = "source_payment_attempt_id")
    private UUID sourcePaymentAttemptId;

    @Column(name = "failure_reason", length = 500)
    private String failureReason;

    @Column(name = "refund_percentage", precision = 5, scale = 2)
    private BigDecimal refundPercentage;

    @Column(name = "grace_period_applied", nullable = false)
    private boolean gracePeriodApplied = false;

    @Column(name = "admin_override", nullable = false)
    private boolean adminOverride = false;

    @Column(name = "override_note", length = 1000)
    private String overrideNote;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "decided_by")
    private UUID decidedBy;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "provider_reference", length = 180)
    private String providerReference;

    @Column(name = "paid_by")
    private UUID paidBy;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BookingRefundEntity() {}

    public BookingRefundEntity(UUID bookingId, String bookingReference, UUID customerId, UUID designerId,
            BigDecimal amount, String reason, UUID createdBy) {
        this.bookingId = bookingId;
        this.bookingReference = bookingReference;
        this.customerId = customerId;
        this.designerId = designerId;
        this.amount = amount;
        this.reason = reason;
        this.createdBy = createdBy;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void decide(UUID actorId, boolean approve) {
        this.status = approve ? "APPROVED" : "REJECTED";
        this.failureReason = null;
        this.decidedBy = actorId;
        this.decidedAt = Instant.now();
        this.updatedAt = this.decidedAt;
    }

    public void markPaid(UUID actorId, String providerReference) {
        this.status = "PAID";
        this.failureReason = null;
        this.paidBy = actorId;
        this.providerReference = providerReference;
        this.paidAt = Instant.now();
        this.updatedAt = this.paidAt;
    }

    public void markFailed(String failureReason) {
        this.status = "FAILED";
        this.failureReason = failureReason;
        this.updatedAt = Instant.now();
    }

    public void resetForRetry() {
        this.status = "APPROVED";
        this.failureReason = null;
        this.updatedAt = Instant.now();
    }

    public void setPolicy(String refundMethod, String policyReason, BigDecimal designerCompensation) {
        this.refundMethod = refundMethod;
        this.policyReason = policyReason;
        this.designerCompensation = designerCompensation == null ? BigDecimal.ZERO : designerCompensation;
        this.updatedAt = Instant.now();
    }

    public void attachAuditMetadata(String idempotencyKey, UUID sourcePaymentAttemptId,
            BigDecimal refundPercentage, boolean gracePeriodApplied, boolean adminOverride, String overrideNote) {
        this.idempotencyKey = idempotencyKey;
        this.sourcePaymentAttemptId = sourcePaymentAttemptId;
        this.refundPercentage = refundPercentage;
        this.gracePeriodApplied = gracePeriodApplied;
        this.adminOverride = adminOverride;
        this.overrideNote = overrideNote;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getBookingId() { return bookingId; }
    public String getBookingReference() { return bookingReference; }
    public UUID getCustomerId() { return customerId; }
    public UUID getDesignerId() { return designerId; }
    public BigDecimal getAmount() { return amount; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public String getRefundMethod() { return refundMethod; }
    public String getPolicyReason() { return policyReason; }
    public BigDecimal getDesignerCompensation() { return designerCompensation; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public UUID getSourcePaymentAttemptId() { return sourcePaymentAttemptId; }
    public String getFailureReason() { return failureReason; }
    public BigDecimal getRefundPercentage() { return refundPercentage; }
    public boolean isGracePeriodApplied() { return gracePeriodApplied; }
    public boolean isAdminOverride() { return adminOverride; }
    public String getOverrideNote() { return overrideNote; }
    public UUID getCreatedBy() { return createdBy; }
    public UUID getDecidedBy() { return decidedBy; }
    public Instant getDecidedAt() { return decidedAt; }
    public String getProviderReference() { return providerReference; }
    public UUID getPaidBy() { return paidBy; }
    public Instant getPaidAt() { return paidAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
