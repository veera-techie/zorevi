package com.zorevi.booking.service;

import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.entity.DesignerPayoutEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.repository.DesignerPayoutRepository;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.entity.BookingHistoryEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingNoShowService {
    private final BookingRepository bookings;
    private final BookingHistoryRepository history;
    private final BookingRefundRepository refunds;
    private final DesignerPayoutRepository payouts;
    private final BookingPaymentAttemptRepository paymentAttempts;
    private final UserNotificationRepository notifications;
    private final PlatformAdminSettingService settings;
    private final AdminActionAuditService audit;
    private final Clock clock;

    @Autowired
    public BookingNoShowService(
            BookingRepository bookings,
            BookingHistoryRepository history,
            BookingRefundRepository refunds,
            DesignerPayoutRepository payouts,
            BookingPaymentAttemptRepository paymentAttempts,
            UserNotificationRepository notifications,
            PlatformAdminSettingService settings,
            AdminActionAuditService audit) {
        this(bookings, history, refunds, payouts, paymentAttempts, notifications, settings, audit, Clock.systemUTC());
    }

    public BookingNoShowService(
            BookingRepository bookings,
            BookingHistoryRepository history,
            BookingRefundRepository refunds,
            DesignerPayoutRepository payouts,
            BookingPaymentAttemptRepository paymentAttempts,
            UserNotificationRepository notifications,
            PlatformAdminSettingService settings,
            AdminActionAuditService audit,
            Clock clock) {
        this.bookings = bookings;
        this.history = history;
        this.refunds = refunds;
        this.payouts = payouts;
        this.paymentAttempts = paymentAttempts;
        this.notifications = notifications;
        this.settings = settings;
        this.audit = audit;
        this.clock = clock == null ? Clock.systemUTC() : clock;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingEntity stylistCheckIn(UserEntity stylist, String reference) {
        requireRole(stylist, UserRole.PERSONAL_STYLIST);
        BookingEntity b = loadBookingForUpdate(reference);
        if (!b.getDesignerId().equals(stylist.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigned stylist can check in.");
        }
        if (!"CONFIRMED".equals(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Check-in is available for confirmed appointments only.");
        }
        if (b.getCheckedInAt() == null) {
            b.markCheckedIn();
            bookings.save(b);
            history.save(new BookingHistoryEntity(b.getId(), stylist.getId(), "PERSONAL_STYLIST", "STYLIST_CHECKED_IN",
                    b.getStatus(), b.getStatus(), "Personal stylist checked in at meeting venue",
                    b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                    b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                    "Your stylist has checked in",
                    b.getDesignerName() + " has checked in for booking " + b.getBookingReference()
                            + " at " + (StringUtils.hasText(b.getMeetingLocation()) ? b.getMeetingLocation() : "the venue") + ".",
                    "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        }
        return b;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingEntity reportCustomerNoShow(UserEntity stylist, String reference, String note) {
        requireRole(stylist, UserRole.PERSONAL_STYLIST);
        BookingEntity b = loadBookingForUpdate(reference);
        if (!b.getDesignerId().equals(stylist.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigned stylist can report a customer no-show.");
        }
        if (!"CONFIRMED".equals(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only confirmed sessions can be flagged for no-show.");
        }
        if (b.getCheckedInAt() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Stylist check-in at the venue is required before reporting a customer no-show.");
        }
        if ("REPORTED".equals(b.getNoShowStatus()) || "VERIFIED_CUSTOMER_NO_SHOW".equals(b.getNoShowStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A no-show report has already been submitted.");
        }

        int graceMinutes = settings.getCancellationPolicyConfig().noShowGraceMinutes();
        String cleanNote = StringUtils.hasText(note) ? note.trim() : "Customer did not arrive at scheduled check-in time.";
        b.reportCustomerNoShow(cleanNote, graceMinutes, clock.instant());
        bookings.save(b);

        history.save(new BookingHistoryEntity(b.getId(), stylist.getId(), "PERSONAL_STYLIST", "CUSTOMER_NO_SHOW_REPORTED",
                b.getStatus(), b.getStatus(),
                cleanNote + " (" + graceMinutes + "-min grace period started; verification required before settlement)",
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getScheduledDate(), b.getStartTime(), b.getEndTime()));

        notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                "Action Required — Stylist waiting (" + graceMinutes + "-min grace period)",
                b.getDesignerName() + " checked in and reported you missing for booking " + b.getBookingReference()
                        + ". You have a " + graceMinutes + "-minute grace period to join before Admin verification.",
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        return b;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingEntity reportStylistNoShow(UserEntity customer, String reference, String note) {
        requireRole(customer, UserRole.CUSTOMER);
        BookingEntity b = loadBookingForUpdate(reference);
        if (!b.getCustomerId().equals(customer.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the customer on this booking can report stylist no-show.");
        }
        if (!"CONFIRMED".equals(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stylist no-show can be reported on confirmed sessions only.");
        }
        String cleanNote = StringUtils.hasText(note) ? note.trim() : "Customer reported personal stylist did not attend session.";
        boolean hasPaid = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount()).signum() > 0;
        b.resolveNoShow("VERIFIED_STYLIST_NO_SHOW", cleanNote);
        b.applyCancellation("CUSTOMER", cleanNote, "STYLIST_NO_SHOW",
                hasPaid ? new BigDecimal("100.00") : BigDecimal.ZERO,
                hasPaid ? "CHOICE_PENDING" : "NONE", hasPaid);
        bookings.save(b);

        history.save(new BookingHistoryEntity(b.getId(), customer.getId(), "CUSTOMER", "STYLIST_NO_SHOW_REPORTED",
                "CONFIRMED", b.getStatus(), cleanNote,
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getScheduledDate(), b.getStartTime(), b.getEndTime()));

        notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                "Stylist no-show recorded — Choose full refund or free reassignment",
                "We have released booking " + b.getBookingReference()
                        + ". Select a 100% advance refund (demo) or free stylist reassignment.",
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        notifications.save(new UserNotificationEntity(b.getDesignerId(), "BOOKING",
                "No-show reported on booking " + b.getBookingReference(),
                "The customer reported a stylist no-show for booking " + b.getBookingReference() + ".",
                "/designer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        return b;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingEntity adminVerifyCustomerNoShow(UserEntity admin, String reference, boolean confirmNoShow,
            boolean deductCommission, boolean refundCustomerInstead, String note) {
        requireRole(admin, UserRole.ADMIN);
        BookingEntity b = loadBookingForUpdate(reference);
        if (!List.of("REPORTED", "CHECKED_IN", "NONE").contains(b.getNoShowStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This no-show report has already been finalized.");
        }
        Instant now = clock.instant();
        if (confirmNoShow && b.getNoShowGraceDeadline() != null && now.isBefore(b.getNoShowGraceDeadline())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The 30-minute customer grace period has not elapsed yet.");
        }

        String cleanNote = StringUtils.hasText(note) ? note.trim() : (confirmNoShow
                ? "Verified customer no-show after 30-minute grace period"
                : "Admin exception: no-show report dismissed");
        String prevStatus = b.getStatus();

        if (!confirmNoShow) {
            b.resolveNoShow("ADMIN_EXCEPTION", cleanNote);
            bookings.save(b);
            history.save(new BookingHistoryEntity(b.getId(), admin.getId(), "ADMIN", "NO_SHOW_DISMISSED",
                    prevStatus, b.getStatus(), cleanNote,
                    b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                    b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
            audit.record(admin, "NO_SHOW_EXCEPTION", "BOOKING", b.getBookingReference(), Map.of("note", cleanNote));
            return b;
        }

        BigDecimal paid = b.getPaidAdvanceAmount();
        b.resolveNoShow("VERIFIED_CUSTOMER_NO_SHOW", cleanNote);

        if (refundCustomerInstead && paid.signum() > 0) {
            b.applyCancellation("ADMIN", cleanNote, "ADMIN_OVERRIDE", new BigDecimal("100.00"), "REQUESTED", false);
            bookings.save(b);
            UUID sourceId = paymentAttempts.findAllByBookingReferenceOrderByCreatedAtDesc(b.getBookingReference()).stream()
                    .filter(a -> "SUCCEEDED".equals(a.getStatus())).map(BookingPaymentAttemptEntity::getId).findFirst().orElse(null);
            BookingRefundEntity refund = new BookingRefundEntity(b.getId(), b.getBookingReference(), b.getCustomerId(),
                    b.getDesignerId(), paid, cleanNote, admin.getId());
            refund.setPolicy("BANK", "ADMIN_NO_SHOW_EXCEPTION_REFUND", BigDecimal.ZERO);
            refund.attachAuditMetadata("NOSHOW-EXC-" + b.getBookingReference(), sourceId,
                    new BigDecimal("100.00"), false, true, cleanNote);
            refunds.save(refund);
        } else {
            b.applyCancellation("ADMIN", cleanNote, "CUSTOMER_NO_SHOW", BigDecimal.ZERO, "NONE", false);
            bookings.save(b);
            // Only after explicit Admin verification allocate advance; do NOT deduct 5% commission unless explicitly approved.
            if (paid.signum() > 0 && payouts.findByBookingId(b.getId()).isEmpty()) {
                BigDecimal rate = deductCommission ? settings.getStandardCommissionRatePercent() : BigDecimal.ZERO;
                BigDecimal commission = rate.signum() > 0
                        ? paid.multiply(rate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;
                DesignerPayoutEntity compensation = new DesignerPayoutEntity(
                        b.getId(), b.getBookingReference(), b.getDesignerId(), paid, commission, admin.getId());
                compensation.decide(admin.getId(), true);
                payouts.save(compensation);
                b.markEscrowReleased();
                bookings.save(b);
            }
        }

        history.save(new BookingHistoryEntity(b.getId(), admin.getId(), "ADMIN", "CUSTOMER_NO_SHOW_VERIFIED",
                prevStatus, b.getStatus(), cleanNote,
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
        audit.record(admin, "NO_SHOW_VERIFIED", "BOOKING", b.getBookingReference(),
                Map.of("deductCommission", deductCommission, "refundCustomerInstead", refundCustomerInstead, "note", cleanNote));
        notifications.save(new UserNotificationEntity(b.getDesignerId(), "BOOKING",
                "No-show verification complete",
                "Admin finalized no-show outcome for booking " + b.getBookingReference() + ".",
                "/designer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                "No-show review completed",
                "Admin completed review for booking " + b.getBookingReference() + ": " + cleanNote,
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        return b;
    }

    private BookingEntity loadBookingForUpdate(String ref) {
        return bookings.findByBookingReferenceForUpdate(ref)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
    }

    private void requireRole(UserEntity actor, UserRole role) {
        if (actor == null || !actor.getRoles().contains(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Unauthorized role for this action.");
        }
    }
}
