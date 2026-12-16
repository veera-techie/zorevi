package com.zorevi.booking.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "bookings")
public class BookingEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "booking_reference", nullable = false, unique = true, length = 64)
    private String bookingReference;

    @Column(name = "booking_group_id")
    private UUID bookingGroupId;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    @Column(name = "personal_stylist_id", nullable = false)
    private UUID designerId;

    @Column(name = "service_id")
    private UUID serviceId;

    @Column(name = "customer_name", nullable = false, length = 160)
    private String customerName;

    @Column(name = "customer_email", nullable = false, length = 320)
    private String customerEmail;

    @Column(name = "personal_stylist_name", nullable = false, length = 160)
    private String designerName;

    @Column(name = "personal_stylist_code", length = 64)
    private String designerCode;

    @Column(name = "service_name", nullable = false, length = 180)
    private String serviceName;

    @Column(length = 160)
    private String occasion;

    @Column(name = "scheduled_date", nullable = false)
    private LocalDate scheduledDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "agreed_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal agreedAmount;

    @Column(name = "advance_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal advanceAmount;

    @Column(name = "balance_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal balanceAmount;

    @Column(name = "meeting_type", nullable = false, length = 80)
    private String meetingType;

    @Column(name = "hub_key", length = 80)
    private String hubKey;

    @Column(name = "meeting_location", length = 500)
    private String meetingLocation;

    @Column(name = "meeting_address", length = 1000)
    private String meetingAddress;

    @Column(name = "meeting_point", length = 300)
    private String meetingPoint;

    @Column(name = "shopping_budget", length = 120)
    private String shoppingBudget;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(name = "payment_status", nullable = false, length = 32)
    private String paymentStatus;

    @Column(name = "paid_advance_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal paidAdvanceAmount = BigDecimal.ZERO;

    @Column(name = "paid_balance_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal paidBalanceAmount = BigDecimal.ZERO;

    @Column(name = "slot_reserved", nullable = false)
    private boolean slotReserved;

    @Column(name = "decline_reason", length = 500)
    private String declineReason;

    @Column(name = "personal_stylist_note", length = 1000)
    private String designerNote;

    @Column(name = "advance_paid_at")
    private Instant advancePaidAt;

    @Column(name = "cancellation_grace_deadline")
    private Instant cancellationGraceDeadline;

    @Column(name = "grace_cancellation_eligible", nullable = false)
    private boolean graceCancellationEligible = false;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "cancelled_by_role", length = 24)
    private String cancelledByRole;

    @Column(name = "cancellation_reason", length = 1000)
    private String cancellationReason;

    @Column(name = "cancellation_type", length = 48)
    private String cancellationType;

    @Column(name = "refund_status", nullable = false, length = 32)
    private String refundStatus = "NONE";

    @Column(name = "free_reschedule_used", nullable = false)
    private boolean freeRescheduleUsed = false;

    @Column(name = "reschedule_requested_date")
    private LocalDate rescheduleRequestedDate;

    @Column(name = "reschedule_requested_time")
    private LocalTime rescheduleRequestedTime;

    @Column(name = "reschedule_requested_end_time")
    private LocalTime rescheduleRequestedEndTime;

    @Column(name = "reschedule_note", length = 1000)
    private String rescheduleNote;

    @Column(name = "reschedule_status", nullable = false, length = 24)
    private String rescheduleStatus = "NONE";

    @Column(name = "checked_in_at")
    private Instant checkedInAt;

    @Column(name = "no_show_reported_at")
    private Instant noShowReportedAt;

    @Column(name = "no_show_grace_deadline")
    private Instant noShowGraceDeadline;

    @Column(name = "no_show_status", nullable = false, length = 32)
    private String noShowStatus = "NONE";

    @Column(name = "no_show_report_note", length = 1000)
    private String noShowReportNote;

    @Column(name = "reassignment_offered", nullable = false)
    private boolean reassignmentOffered = false;

    @Column(name = "reassigned_from_reference", length = 64)
    private String reassignedFromReference;

    @Column(name = "reservation_expires_at")
    private Instant reservationExpiresAt;

    @Column(name = "cancellation_policy_percent", precision = 5, scale = 2)
    private BigDecimal cancellationPolicyPercent;

    @Column(name = "escrow_status", nullable = false, length = 24)
    private String escrowStatus = "NONE";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BookingEntity() {}

    public BookingEntity(String bookingReference, UUID customerId, UUID designerId, UUID serviceId,
            String customerName, String customerEmail, String designerName, String designerCode,
            String serviceName, String occasion, LocalDate date, LocalTime start, LocalTime end,
            int duration, BigDecimal amount, BigDecimal advance, BigDecimal balance,
            String meetingType, String hubKey, String meetingLocation, String meetingAddress,
            String meetingPoint, String shoppingBudget, String notes) {
        this.bookingReference = bookingReference;
        this.customerId = customerId;
        this.designerId = designerId;
        this.serviceId = serviceId;
        this.customerName = customerName;
        this.customerEmail = customerEmail;
        this.designerName = designerName;
        this.designerCode = designerCode;
        this.serviceName = serviceName;
        this.occasion = occasion;
        this.scheduledDate = date;
        this.startTime = start;
        this.endTime = end;
        this.durationMinutes = duration;
        this.agreedAmount = amount;
        this.advanceAmount = advance;
        this.balanceAmount = balance;
        this.meetingType = meetingType;
        this.hubKey = hubKey;
        this.meetingLocation = meetingLocation;
        this.meetingAddress = meetingAddress;
        this.meetingPoint = meetingPoint;
        this.shoppingBudget = shoppingBudget;
        this.notes = notes;
        this.status = "PENDING_APPROVAL";
        this.paymentStatus = "UNPAID";
        this.slotReserved = true;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
        this.reservationExpiresAt = this.createdAt.plusSeconds(24L * 3600L);
    }

    public void setBookingGroupId(UUID bookingGroupId) {
        this.bookingGroupId = bookingGroupId;
    }

    public void setReassignedFromReference(String reassignedFromReference) {
        this.reassignedFromReference = reassignedFromReference;
    }

    public void setReservationExpiresAt(Instant reservationExpiresAt) {
        this.reservationExpiresAt = reservationExpiresAt;
    }

    public void transition(String next, String reason, String note, boolean reserved) {
        this.status = next;
        this.declineReason = reason;
        this.designerNote = note;
        this.slotReserved = reserved;
        if ("AWAITING_PAYMENT".equals(next)) {
            this.reservationExpiresAt = Instant.now().plusSeconds(30L * 60L);
        } else if ("CONFIRMED".equals(next) || "CANCELLED".equals(next) || "DECLINED".equals(next) || "COMPLETED".equals(next)) {
            this.reservationExpiresAt = null;
        }
        this.updatedAt = Instant.now();
    }

    public void recordVerifiedPayment(String stage, BigDecimal amount, boolean advanceComplete, boolean balanceComplete) {
        recordVerifiedPayment(stage, amount, advanceComplete, balanceComplete, 10);
    }

    public void recordVerifiedPayment(String stage, BigDecimal amount, boolean advanceComplete,
            boolean balanceComplete, int gracePeriodMinutes) {
        Instant now = Instant.now();
        if ("ADVANCE".equals(stage)) {
            this.paidAdvanceAmount = getPaidAdvanceAmount().add(amount);
            if (advanceComplete) {
                this.paymentStatus = "ADVANCE_PAID";
                this.status = "CONFIRMED";
                this.slotReserved = true;
                this.reservationExpiresAt = null;
                this.advancePaidAt = now;
                int safeMinutes = Math.max(1, gracePeriodMinutes);
                this.cancellationGraceDeadline = now.plusSeconds(safeMinutes * 60L);
                this.graceCancellationEligible = true;
                this.escrowStatus = "HELD";
            }
        } else if ("BALANCE".equals(stage)) {
            this.paidBalanceAmount = getPaidBalanceAmount().add(amount);
            if (balanceComplete) {
                this.paymentStatus = "PAID";
                if ("COMPLETED".equals(this.status)) {
                    this.escrowStatus = "RELEASED";
                }
            }
        }
        this.updatedAt = now;
    }

    public void recordPaymentRequiringRefund(String stage, BigDecimal amount) {
        if ("ADVANCE".equals(stage)) {
            this.paidAdvanceAmount = getPaidAdvanceAmount().add(amount);
        } else {
            this.paidBalanceAmount = getPaidBalanceAmount().add(amount);
        }
        this.paymentStatus = "REFUND_DUE";
        this.refundStatus = "REQUESTED";
        this.updatedAt = Instant.now();
    }

    public void applyCancellation(String actorRole, String reason, String cancellationType,
            BigDecimal policyPercent, String refundStatus, boolean offerReassignment) {
        Instant now = Instant.now();
        this.status = "CANCELLED";
        this.slotReserved = false;
        this.reservationExpiresAt = null;
        this.cancelledAt = now;
        this.cancelledByRole = actorRole;
        this.cancellationReason = reason;
        this.declineReason = reason;
        this.cancellationType = cancellationType;
        this.cancellationPolicyPercent = policyPercent;
        this.refundStatus = refundStatus == null ? "NONE" : refundStatus;
        this.reassignmentOffered = offerReassignment;
        this.graceCancellationEligible = "CUSTOMER_GRACE_PERIOD".equals(cancellationType);
        if (getPaidAdvanceAmount().add(getPaidBalanceAmount()).signum() > 0) {
            if ("PAID".equals(this.refundStatus)) {
                this.paymentStatus = policyPercent != null && policyPercent.compareTo(new BigDecimal("100")) >= 0
                        ? "REFUNDED"
                        : "PARTIALLY_REFUNDED";
            } else if (!"NONE".equals(this.refundStatus)) {
                this.paymentStatus = "REFUND_DUE";
            }
        }
        this.updatedAt = now;
    }

    public void setGraceWindowForTest(Instant advancePaidAt, Instant graceDeadline) {
        this.advancePaidAt = advancePaidAt;
        this.cancellationGraceDeadline = graceDeadline;
        this.graceCancellationEligible = graceDeadline != null;
    }

    public void markRefundDue() {
        this.paymentStatus = "REFUND_DUE";
        this.refundStatus = "REQUESTED";
        this.updatedAt = Instant.now();
    }

    public void markRefundStatus(String refundStatus) {
        this.refundStatus = refundStatus == null ? "NONE" : refundStatus;
        this.updatedAt = Instant.now();
    }

    public void markRefundCompleted(boolean fullyRefunded) {
        this.paymentStatus = fullyRefunded ? "REFUNDED" : "PARTIALLY_REFUNDED";
        this.refundStatus = "PAID";
        this.reassignmentOffered = false;
        this.updatedAt = Instant.now();
    }

    public void markReassignedOut(String replacementReference) {
        this.reassignmentOffered = false;
        this.refundStatus = "REASSIGNED";
        this.designerNote = "Customer opted for free reassignment to booking " + replacementReference;
        this.updatedAt = Instant.now();
    }

    public void markReassignedConfirmedFrom(BookingEntity source) {
        this.status = "CONFIRMED";
        this.paidAdvanceAmount = source.getPaidAdvanceAmount();
        this.paidBalanceAmount = source.getPaidBalanceAmount();
        boolean balancePaid = this.paidBalanceAmount.compareTo(this.balanceAmount) >= 0 && this.paidBalanceAmount.signum() > 0;
        this.paymentStatus = balancePaid ? "PAID" : (this.paidAdvanceAmount.signum() > 0 ? "ADVANCE_PAID" : "UNPAID");
        this.slotReserved = true;
        this.reservationExpiresAt = null;
        this.advancePaidAt = source.getAdvancePaidAt();
        this.cancellationGraceDeadline = source.getCancellationGraceDeadline();
        this.graceCancellationEligible = false;
        this.reassignedFromReference = source.getBookingReference();
        this.escrowStatus = source.getEscrowStatus();
        this.updatedAt = Instant.now();
    }

    public void propose(LocalDate date, LocalTime start, LocalTime end, String note) {
        this.scheduledDate = date;
        this.startTime = start;
        this.endTime = end;
        this.durationMinutes = (int) java.time.Duration.between(start, end).toMinutes();
        this.status = "ALTERNATIVE_PROPOSED";
        this.designerNote = note;
        this.slotReserved = true;
        this.updatedAt = Instant.now();
    }

    public void requestReschedule(LocalDate date, LocalTime start, LocalTime end, String note) {
        this.rescheduleRequestedDate = date;
        this.rescheduleRequestedTime = start;
        this.rescheduleRequestedEndTime = end;
        this.rescheduleNote = note;
        this.rescheduleStatus = "REQUESTED";
        this.updatedAt = Instant.now();
    }

    public void approveReschedule() {
        this.scheduledDate = this.rescheduleRequestedDate;
        this.startTime = this.rescheduleRequestedTime;
        this.endTime = this.rescheduleRequestedEndTime;
        this.durationMinutes = (int) java.time.Duration.between(this.startTime, this.endTime).toMinutes();
        this.rescheduleStatus = "APPROVED";
        this.freeRescheduleUsed = true;
        // Important: do NOT reset advancePaidAt or cancellationGraceDeadline upon reschedule.
        this.updatedAt = Instant.now();
    }

    public void rejectReschedule(String note) {
        this.rescheduleStatus = "REJECTED";
        if (note != null) {
            this.rescheduleNote = note;
        }
        this.updatedAt = Instant.now();
    }

    public void markCheckedIn() {
        this.checkedInAt = Instant.now();
        this.noShowStatus = "CHECKED_IN";
        this.updatedAt = this.checkedInAt;
    }

    public void reportCustomerNoShow(String note, int graceMinutes) {
        reportCustomerNoShow(note, graceMinutes, Instant.now());
    }

    public void reportCustomerNoShow(String note, int graceMinutes, Instant reportedAt) {
        Instant now = reportedAt == null ? Instant.now() : reportedAt;
        this.noShowReportedAt = now;
        this.noShowGraceDeadline = now.plusSeconds(Math.max(1, graceMinutes) * 60L);
        this.noShowStatus = "REPORTED";
        this.noShowReportNote = note;
        this.updatedAt = now;
    }

    public void resolveNoShow(String nextNoShowStatus, String note) {
        this.noShowStatus = nextNoShowStatus;
        if (note != null) {
            this.noShowReportNote = note;
        }
        this.updatedAt = Instant.now();
    }

    public void markEscrowReleased() {
        this.escrowStatus = "RELEASED";
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getBookingReference() { return bookingReference; }
    public UUID getBookingGroupId() { return bookingGroupId; }
    public UUID getCustomerId() { return customerId; }
    public UUID getDesignerId() { return designerId; }
    public UUID getServiceId() { return serviceId; }
    public String getCustomerName() { return customerName; }
    public String getCustomerEmail() { return customerEmail; }
    public String getDesignerName() { return designerName; }
    public String getDesignerCode() { return designerCode; }
    public String getServiceName() { return serviceName; }
    public String getOccasion() { return occasion; }
    public LocalDate getScheduledDate() { return scheduledDate; }
    public LocalTime getStartTime() { return startTime; }
    public LocalTime getEndTime() { return endTime; }
    public int getDurationMinutes() { return durationMinutes; }
    public BigDecimal getAgreedAmount() { return agreedAmount; }
    public BigDecimal getAdvanceAmount() { return advanceAmount; }
    public BigDecimal getBalanceAmount() { return balanceAmount; }
    public BigDecimal getPaidAdvanceAmount() { return paidAdvanceAmount == null ? BigDecimal.ZERO : paidAdvanceAmount; }
    public BigDecimal getPaidBalanceAmount() { return paidBalanceAmount == null ? BigDecimal.ZERO : paidBalanceAmount; }
    public String getMeetingType() { return meetingType; }
    public String getHubKey() { return hubKey; }
    public String getMeetingLocation() { return meetingLocation; }
    public String getMeetingAddress() { return meetingAddress; }
    public String getMeetingPoint() { return meetingPoint; }
    public String getShoppingBudget() { return shoppingBudget; }
    public String getNotes() { return notes; }
    public String getStatus() { return status; }
    public String getPaymentStatus() { return paymentStatus; }
    public boolean isSlotReserved() { return slotReserved; }
    public String getDeclineReason() { return declineReason; }
    public String getDesignerNote() { return designerNote; }
    public Instant getAdvancePaidAt() { return advancePaidAt; }
    public Instant getCancellationGraceDeadline() { return cancellationGraceDeadline; }
    public boolean isGraceCancellationEligible() { return graceCancellationEligible; }
    public Instant getCancelledAt() { return cancelledAt; }
    public String getCancelledByRole() { return cancelledByRole; }
    public String getCancellationReason() { return cancellationReason; }
    public String getCancellationType() { return cancellationType; }
    public String getRefundStatus() { return refundStatus; }
    public boolean isFreeRescheduleUsed() { return freeRescheduleUsed; }
    public LocalDate getRescheduleRequestedDate() { return rescheduleRequestedDate; }
    public LocalTime getRescheduleRequestedTime() { return rescheduleRequestedTime; }
    public LocalTime getRescheduleRequestedEndTime() { return rescheduleRequestedEndTime; }
    public String getRescheduleNote() { return rescheduleNote; }
    public String getRescheduleStatus() { return rescheduleStatus; }
    public Instant getCheckedInAt() { return checkedInAt; }
    public Instant getNoShowReportedAt() { return noShowReportedAt; }
    public Instant getNoShowGraceDeadline() { return noShowGraceDeadline; }
    public String getNoShowStatus() { return noShowStatus; }
    public String getNoShowReportNote() { return noShowReportNote; }
    public boolean isReassignmentOffered() { return reassignmentOffered; }
    public String getReassignedFromReference() { return reassignedFromReference; }
    public Instant getReservationExpiresAt() { return reservationExpiresAt; }
    public BigDecimal getCancellationPolicyPercent() { return cancellationPolicyPercent; }
    public String getEscrowStatus() { return escrowStatus; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
