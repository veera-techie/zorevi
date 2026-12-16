package com.zorevi.booking.service;

import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.booking.dto.BookingDtos.*;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.entity.BookingHistoryEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.catalog.service.PlatformAdminSettingService.CancellationPolicyConfig;
import com.zorevi.catalog.service.PlatformAdminSettingService.RefundTier;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingCancellationRefundService {
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private final BookingRepository bookings;
    private final BookingHistoryRepository history;
    private final BookingRefundRepository refunds;
    private final BookingPaymentAttemptRepository paymentAttempts;
    private final UserNotificationRepository notifications;
    private final PlatformAdminSettingService settings;
    private final ZorWalletService wallet;
    private final AdminActionAuditService audit;
    private final boolean demoEnabled;
    private final Clock clock;

    @Autowired
    public BookingCancellationRefundService(
            BookingRepository bookings,
            BookingHistoryRepository history,
            BookingRefundRepository refunds,
            BookingPaymentAttemptRepository paymentAttempts,
            UserNotificationRepository notifications,
            PlatformAdminSettingService settings,
            ZorWalletService wallet,
            AdminActionAuditService audit,
            @Value("${payment.demo.enabled:true}") boolean demoEnabled) {
        this(bookings, history, refunds, paymentAttempts, notifications, settings, wallet, audit, demoEnabled, Clock.systemUTC());
    }

    public BookingCancellationRefundService(
            BookingRepository bookings,
            BookingHistoryRepository history,
            BookingRefundRepository refunds,
            BookingPaymentAttemptRepository paymentAttempts,
            UserNotificationRepository notifications,
            PlatformAdminSettingService settings,
            ZorWalletService wallet,
            AdminActionAuditService audit,
            boolean demoEnabled,
            Clock clock) {
        this.bookings = bookings;
        this.history = history;
        this.refunds = refunds;
        this.paymentAttempts = paymentAttempts;
        this.notifications = notifications;
        this.settings = settings;
        this.wallet = wallet;
        this.audit = audit;
        this.demoEnabled = demoEnabled;
        this.clock = clock == null ? Clock.systemUTC() : clock;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public CancellationEligibilityResponse getEligibility(UserEntity actor, String reference) {
        BookingEntity b = loadParticipantBooking(actor, reference, false);
        Instant now = clock.instant();
        CancellationPolicyConfig policy = settings.getCancellationPolicyConfig();
        boolean cancellable = List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED", "AWAITING_PAYMENT", "CONFIRMED")
                .contains(b.getStatus());
        boolean withinGrace = isWithinGracePeriod(b, now);
        long graceRemaining = withinGrace
                ? Math.max(0L, Duration.between(now, b.getCancellationGraceDeadline()).getSeconds())
                : 0L;
        long hoursUntil = hoursUntilAppointment(b, now);
        boolean within24h = hoursUntil < policy.normalCancellationHours();
        BigDecimal paid = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());

        List<ConfiguredTierSummary> tierSummaries = policy.tiers().stream()
                .map(t -> new ConfiguredTierSummary(t.minHoursBeforeAppointment(), t.maxHoursBeforeAppointment(), t.refundPercent(), t.label()))
                .toList();

        if (paid.signum() <= 0) {
            return new CancellationEligibilityResponse(
                    b.getBookingReference(), b.getStatus(), b.getPaymentStatus(), cancellable,
                    false, within24h, b.getAdvancePaidAt(), b.getCancellationGraceDeadline(), now, 0L,
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                    "NO_PAYMENT_MADE",
                    "Your payment is not yet verified or no advance has been collected. Cancelling now incurs no charge.",
                    false, tierSummaries);
        }

        if (withinGrace) {
            return new CancellationEligibilityResponse(
                    b.getBookingReference(), b.getStatus(), b.getPaymentStatus(), cancellable,
                    true, within24h, b.getAdvancePaidAt(), b.getCancellationGraceDeadline(), now, graceRemaining,
                    paid, paid.setScale(2, RoundingMode.HALF_UP), new BigDecimal("100.00"),
                    "GRACE_PERIOD_10_MIN",
                    "You can cancel this booking within the next 10 minutes and receive a full refund of your advance payment.",
                    false, tierSummaries);
        }

        Optional<RefundTier> matchedTier = matchConfiguredTier(policy.tiers(), hoursUntil);
        if (matchedTier.isPresent()) {
            RefundTier tier = matchedTier.get();
            BigDecimal expected = paid.multiply(tier.refundPercent())
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            return new CancellationEligibilityResponse(
                    b.getBookingReference(), b.getStatus(), b.getPaymentStatus(), cancellable,
                    false, within24h, b.getAdvancePaidAt(), b.getCancellationGraceDeadline(), now, 0L,
                    paid, expected, tier.refundPercent(),
                    "CONFIGURED_TIER",
                    "Your 10-minute cancellation grace period has ended. The standard cancellation and refund policy now applies ("
                            + tier.refundPercent().stripTrailingZeros().toPlainString() + "% configured tier).",
                    expected.signum() > 0 && within24h, tierSummaries);
        }

        String msg = within24h
                ? "Your 10-minute cancellation grace period has ended and the appointment is within "
                        + policy.normalCancellationHours()
                        + " hours. Standard short-notice cancellation rules and Admin exception review now apply."
                : "Your 10-minute cancellation grace period has ended. The standard cancellation and refund policy now applies.";

        return new CancellationEligibilityResponse(
                b.getBookingReference(), b.getStatus(), b.getPaymentStatus(), cancellable,
                false, within24h, b.getAdvancePaidAt(), b.getCancellationGraceDeadline(), now, 0L,
                paid, null, null,
                within24h ? "AFTER_GRACE_SHORT_NOTICE_ADMIN_REVIEW" : "AFTER_GRACE_ADMIN_POLICY_REVIEW",
                msg, true, tierSummaries);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingEntity cancel(UserEntity actor, String reference, CancelRequest request, String headerIdempotencyKey) {
        BookingEntity b = loadParticipantBooking(actor, reference, true);
        String key = resolveIdempotencyKey(request == null ? null : request.idempotencyKey(), headerIdempotencyKey);

        // Idempotent replay protection
        if (StringUtils.hasText(key)) {
            Optional<BookingRefundEntity> existingRefund = refunds.findByBookingIdAndIdempotencyKey(b.getId(), key);
            if (existingRefund.isPresent()) {
                return b;
            }
        }

        if ("CANCELLED".equals(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has already been cancelled.");
        }
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED", "AWAITING_PAYMENT", "CONFIRMED").contains(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking can no longer be cancelled.");
        }

        Instant now = clock.instant();
        boolean isDesignerActor = actor.getRoles().contains(UserRole.PERSONAL_STYLIST) && actor.getId().equals(b.getDesignerId())
                && !actor.getId().equals(b.getCustomerId());
        boolean isAdminActor = actor.getRoles().contains(UserRole.ADMIN);

        String previousStatus = b.getStatus();
        String cleanReason = request != null && StringUtils.hasText(request.reason()) ? request.reason().trim() : null;
        String refundMethod = normalizeRefundMethod(request == null ? null : request.refundMethod());
        boolean emergencyRequest = request != null && Boolean.TRUE.equals(request.emergencyRequest());
        BigDecimal verifiedPaid = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());

        if (isDesignerActor) {
            handleStylistCancellation(b, actor, previousStatus, cleanReason, verifiedPaid, refundMethod, key, now);
            return b;
        }

        if (isAdminActor) {
            String reason = cleanReason == null ? "Cancelled by administrator override" : cleanReason;
            b.applyCancellation("ADMIN", reason, "ADMIN_OVERRIDE",
                    verifiedPaid.signum() > 0 ? new BigDecimal("100.00") : BigDecimal.ZERO,
                    verifiedPaid.signum() > 0 ? "REQUESTED" : "NONE", false);
            bookings.save(b);
            if (verifiedPaid.signum() > 0) {
                createLinkedRefundIfAbsent(b, verifiedPaid, new BigDecimal("100.00"), reason, refundMethod,
                        "ADMIN_OVERRIDE", false, true, reason, key, actor.getId(), false);
            }
            recordHistory(b, actor, "ADMIN", "ADMIN_CANCELLED", previousStatus, reason);
            audit.record(actor, "BOOKING_ADMIN_CANCEL", "BOOKING", b.getBookingReference(),
                    Map.of("reason", reason, "paidAmount", verifiedPaid));
            notifyBoth(b, "BOOKING", "Booking cancelled by Admin",
                    "Booking " + b.getBookingReference() + " was cancelled under Admin review.");
            return b;
        }

        // Customer cancellation
        if (verifiedPaid.signum() <= 0) {
            String reason = cleanReason == null ? "Customer cancelled before advance payment" : cleanReason;
            b.applyCancellation("CUSTOMER", reason, "CUSTOMER_STANDARD", BigDecimal.ZERO, "NONE", false);
            bookings.save(b);
            recordHistory(b, actor, "CUSTOMER", "CANCELLED", previousStatus, reason);
            notifyDesigner(b, "Booking cancelled",
                    b.getCustomerName() + " cancelled booking " + b.getBookingReference() + ".");
            return b;
        }

        boolean withinGrace = isWithinGracePeriod(b, now);
        if (withinGrace) {
            String reason = cleanReason == null
                    ? "Customer cancelled within 10-minute grace period"
                    : cleanReason;
            b.applyCancellation("CUSTOMER", reason, "CUSTOMER_GRACE_PERIOD",
                    new BigDecimal("100.00"), demoEnabled ? "PAID" : "APPROVED", false);
            bookings.save(b);
            BookingRefundEntity refund = createLinkedRefundIfAbsent(b, verifiedPaid, new BigDecimal("100.00"),
                    reason, refundMethod, "10_MIN_GRACE_PERIOD", true, false, null, key, actor.getId(), demoEnabled);
            recordHistory(b, actor, "CUSTOMER", "GRACE_PERIOD_CANCELLED", previousStatus,
                    reason + " (100% advance demo refund: ₹" + verifiedPaid.toPlainString() + ")");
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT",
                    "10-minute grace cancellation — Full demo refund processed",
                    "Your booking " + b.getBookingReference() + " was cancelled within the 10-minute grace period. Demo refund of ₹"
                            + verifiedPaid.toPlainString() + " (" + refund.getStatus() + ") has been recorded.",
                    "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
            notifyDesigner(b, "Booking cancelled in grace period",
                    b.getCustomerName() + " cancelled booking " + b.getBookingReference()
                            + " within the 10-minute grace period. Your slot has been released.");
            return b;
        }

        // Post-grace period customer cancellation
        CancellationPolicyConfig policy = settings.getCancellationPolicyConfig();
        long hoursUntil = hoursUntilAppointment(b, now);
        Optional<RefundTier> matchedTier = emergencyRequest ? Optional.empty() : matchConfiguredTier(policy.tiers(), hoursUntil);
        String cancelType = emergencyRequest ? "CUSTOMER_EMERGENCY" : "CUSTOMER_STANDARD";
        String reason = cleanReason == null ? "Customer cancelled after 10-minute grace period" : cleanReason;

        if (matchedTier.isPresent()) {
            RefundTier tier = matchedTier.get();
            BigDecimal refundAmt = verifiedPaid.multiply(tier.refundPercent())
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            String nextRefundStatus = refundAmt.signum() > 0 ? "REQUESTED" : "NONE";
            b.applyCancellation("CUSTOMER", reason, cancelType, tier.refundPercent(), nextRefundStatus, false);
            bookings.save(b);
            if (refundAmt.signum() > 0) {
                createLinkedRefundIfAbsent(b, refundAmt, tier.refundPercent(), reason, refundMethod,
                        "STANDARD_TIER_" + tier.refundPercent().stripTrailingZeros().toPlainString() + "PCT",
                        false, false, null, key, actor.getId(), false);
            }
            recordHistory(b, actor, "CUSTOMER", "STANDARD_CANCELLED", previousStatus, reason);
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT",
                    refundAmt.signum() > 0 ? "Refund request submitted" : "Booking cancelled",
                    refundAmt.signum() > 0
                            ? "Booking " + b.getBookingReference() + " cancelled after the grace period. Configured policy refund of ₹"
                                    + refundAmt.toPlainString() + " is queued for processing."
                            : "Booking " + b.getBookingReference() + " cancelled under configured standard policy (0% refund).",
                    "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
            notifyDesigner(b, "Booking cancelled",
                    b.getCustomerName() + " cancelled booking " + b.getBookingReference() + ".");
            return b;
        }

        // No unapproved refund percentages invented: queue for Admin review
        b.applyCancellation("CUSTOMER", reason, cancelType, null, "REQUESTED", false);
        bookings.save(b);
        createLinkedRefundIfAbsent(b, verifiedPaid, null, reason, refundMethod,
                emergencyRequest ? "CUSTOMER_EMERGENCY_REVIEW" : "ADMIN_POLICY_REVIEW",
                false, false, "Awaiting Admin decision on post-grace cancellation policy", key, actor.getId(), false);
        recordHistory(b, actor, "CUSTOMER", emergencyRequest ? "EMERGENCY_CANCEL_REQUESTED" : "CANCELLED_PENDING_REVIEW",
                previousStatus, reason);
        notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT",
                "Cancellation submitted for Admin review",
                "Your booking " + b.getBookingReference() + " was cancelled after the 10-minute grace period and is under Admin review per Zorevi cancellation policy.",
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        notifyDesigner(b, "Booking cancelled",
                b.getCustomerName() + " cancelled booking " + b.getBookingReference() + ".");
        return b;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingRefundEntity retryFailedRefund(UserEntity admin, UUID refundId, String providerReference) {
        if (admin == null || !admin.getRoles().contains(UserRole.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access is required.");
        }
        BookingRefundEntity refund = refunds.findByIdForUpdate(refundId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Refund record not found."));
        if (!List.of("FAILED", "APPROVED", "REQUESTED").contains(refund.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending or failed refunds can be retried.");
        }
        String ref = StringUtils.hasText(providerReference)
                ? providerReference.trim()
                : PublicIdGenerator.generateUniqueCode("DEMO-REF-RETRY", refunds::existsByProviderReference);
        refund.resetForRetry();
        refund.markPaid(admin.getId(), ref);
        refunds.save(refund);

        BookingEntity booking = bookings.findByBookingReferenceForUpdate(refund.getBookingReference())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        if ("WALLET".equalsIgnoreCase(refund.getRefundMethod())) {
            wallet.credit(refund.getCustomerId(), refund.getBookingReference(), "REFUND",
                    refund.getAmount(), "Demo ZorWallet refund retry for " + refund.getBookingReference());
        }
        BigDecimal totalPaidRefunds = refunds.findAllByBookingId(booking.getId()).stream()
                .filter(r -> "PAID".equals(r.getStatus()))
                .map(BookingRefundEntity::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal verifiedPaid = booking.getPaidAdvanceAmount().add(booking.getPaidBalanceAmount());
        booking.markRefundCompleted(totalPaidRefunds.compareTo(verifiedPaid) >= 0);
        bookings.save(booking);

        audit.record(admin, "REFUND_RETRIED", "REFUND", refund.getId().toString(),
                Map.of("bookingReference", refund.getBookingReference(), "providerReference", ref));
        notifications.save(new UserNotificationEntity(booking.getCustomerId(), "PAYMENT",
                "Refund completed",
                "Your demo refund of ₹" + refund.getAmount().toPlainString() + " for booking "
                        + booking.getBookingReference() + " succeeded (" + ref + ").",
                "/customer/bookings/" + booking.getBookingReference(), booking.getBookingReference()));
        return refund;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<BookingRefundEntity> listBookingRefunds(UserEntity actor, String reference) {
        BookingEntity b = loadParticipantBooking(actor, reference, false);
        return refunds.findAllByBookingReferenceOrderByCreatedAtDesc(b.getBookingReference());
    }

    private void handleStylistCancellation(BookingEntity b, UserEntity actor, String previousStatus, String cleanReason,
            BigDecimal verifiedPaid, String refundMethod, String key, Instant now) {
        String reason = cleanReason == null ? "Personal stylist cancelled appointment" : cleanReason;
        boolean offerChoice = verifiedPaid.signum() > 0;
        b.applyCancellation("PERSONAL_STYLIST", reason, "STYLIST_CANCELLED",
                verifiedPaid.signum() > 0 ? new BigDecimal("100.00") : BigDecimal.ZERO,
                offerChoice ? "CHOICE_PENDING" : "NONE", offerChoice);
        bookings.save(b);
        recordHistory(b, actor, "PERSONAL_STYLIST", "STYLIST_CANCELLED", previousStatus, reason);
        notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                "Stylist cancelled — Choose full refund or free reassignment",
                b.getDesignerName() + " cancelled booking " + b.getBookingReference()
                        + ". You can choose a 100% advance refund (demo) or free reassignment to another stylist.",
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
    }

    private BookingRefundEntity createLinkedRefundIfAbsent(BookingEntity b, BigDecimal amount, BigDecimal pct,
            String reason, String refundMethod, String policyReason, boolean graceApplied, boolean adminOverride,
            String overrideNote, String idempotencyKey, UUID createdBy, boolean autoCompleteDemo) {
        List<BookingRefundEntity> existing = refunds.findAllByBookingId(b.getId());
        BigDecimal activeTotal = existing.stream()
                .filter(r -> !"REJECTED".equals(r.getStatus()))
                .map(BookingRefundEntity::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal verifiedTotal = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());
        if (activeTotal.add(amount).compareTo(verifiedTotal) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A refund record already covers the verified payments for this booking.");
        }

        UUID sourcePaymentId = paymentAttempts.findAllByBookingReferenceOrderByCreatedAtDesc(b.getBookingReference())
                .stream()
                .filter(a -> "SUCCEEDED".equals(a.getStatus()))
                .map(BookingPaymentAttemptEntity::getId)
                .findFirst()
                .orElse(null);

        BookingRefundEntity entity = new BookingRefundEntity(b.getId(), b.getBookingReference(),
                b.getCustomerId(), b.getDesignerId(), amount, reason, createdBy);
        entity.setPolicy(refundMethod, policyReason, BigDecimal.ZERO);
        entity.attachAuditMetadata(idempotencyKey, sourcePaymentId, pct, graceApplied, adminOverride, overrideNote);
        if (autoCompleteDemo) {
            String demoRef = PublicIdGenerator.generateUniqueCode("DEMO-REF", refunds::existsByProviderReference);
            entity.decide(createdBy, true);
            entity.markPaid(createdBy, demoRef);
            if ("WALLET".equalsIgnoreCase(refundMethod)) {
                wallet.credit(b.getCustomerId(), b.getBookingReference(), "REFUND", amount,
                        "Demo 100% advance refund (10-min grace period) for " + b.getBookingReference());
            }
        }
        return refunds.save(entity);
    }

    public boolean isWithinGracePeriod(BookingEntity b, Instant now) {
        return b.getAdvancePaidAt() != null
                && b.getCancellationGraceDeadline() != null
                && !now.isAfter(b.getCancellationGraceDeadline())
                && b.getPaidAdvanceAmount().signum() > 0;
    }

    private long hoursUntilAppointment(BookingEntity b, Instant now) {
        LocalDateTime apptLocal = LocalDateTime.of(b.getScheduledDate(), b.getStartTime());
        Instant apptInstant = apptLocal.atZone(IST).toInstant();
        return Duration.between(now, apptInstant).toHours();
    }

    private Optional<RefundTier> matchConfiguredTier(List<RefundTier> tiers, long hoursUntil) {
        if (tiers == null || tiers.isEmpty()) return Optional.empty();
        for (RefundTier tier : tiers) {
            boolean minOk = hoursUntil >= tier.minHoursBeforeAppointment();
            boolean maxOk = tier.maxHoursBeforeAppointment() == null || hoursUntil < tier.maxHoursBeforeAppointment();
            if (minOk && maxOk) return Optional.of(tier);
        }
        return Optional.empty();
    }

    private BookingEntity loadParticipantBooking(UserEntity actor, String reference, boolean forUpdate) {
        if (actor == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to continue.");
        }
        BookingEntity b = forUpdate
                ? bookings.findByBookingReferenceForUpdate(reference)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."))
                : bookings.findByBookingReference(reference)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        boolean isParticipant = b.getCustomerId().equals(actor.getId())
                || b.getDesignerId().equals(actor.getId())
                || actor.getRoles().contains(UserRole.ADMIN);
        if (!isParticipant) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to access this booking.");
        }
        return b;
    }

    private void recordHistory(BookingEntity b, UserEntity actor, String role, String action, String prevStatus, String reason) {
        history.save(new BookingHistoryEntity(b.getId(), actor.getId(), role, action, prevStatus, b.getStatus(), reason,
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
    }

    private void notifyDesigner(BookingEntity b, String title, String message) {
        notifications.save(new UserNotificationEntity(b.getDesignerId(), "BOOKING", title, message,
                "/designer/bookings/" + b.getBookingReference(), b.getBookingReference()));
    }

    private void notifyBoth(BookingEntity b, String type, String title, String message) {
        notifications.save(new UserNotificationEntity(b.getCustomerId(), type, title, message,
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        notifications.save(new UserNotificationEntity(b.getDesignerId(), type, title, message,
                "/designer/bookings/" + b.getBookingReference(), b.getBookingReference()));
    }

    private String normalizeRefundMethod(String method) {
        if (!StringUtils.hasText(method)) return "BANK";
        String upper = method.trim().toUpperCase(Locale.ROOT);
        return "WALLET".equals(upper) ? "WALLET" : "BANK";
    }

    private String resolveIdempotencyKey(String bodyKey, String headerKey) {
        if (StringUtils.hasText(headerKey)) return headerKey.trim();
        if (StringUtils.hasText(bodyKey)) return bodyKey.trim();
        return null;
    }
}
