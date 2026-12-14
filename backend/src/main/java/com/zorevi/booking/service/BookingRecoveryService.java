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
import com.zorevi.dashboard.entity.BookingReviewEntity;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.BookingReviewRepository;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class BookingRecoveryService {
    private static final TypeReference<List<String>> LIST_TYPE = new TypeReference<>() {};

    private final BookingRepository bookings;
    private final BookingHistoryRepository history;
    private final DesignerProfileRepository profiles;
    private final DesignerAvailabilityService availability;
    private final UserRepository users;
    private final BookingReviewRepository reviews;
    private final BookingRefundRepository refunds;
    private final BookingPaymentAttemptRepository paymentAttempts;
    private final UserNotificationRepository notifications;
    private final ZorWalletService wallet;
    private final AdminActionAuditService audit;
    private final JsonMapper mapper;
    private final boolean demoEnabled;

    @Autowired
    public BookingRecoveryService(
            BookingRepository bookings,
            BookingHistoryRepository history,
            DesignerProfileRepository profiles,
            DesignerAvailabilityService availability,
            UserRepository users,
            BookingReviewRepository reviews,
            BookingRefundRepository refunds,
            BookingPaymentAttemptRepository paymentAttempts,
            UserNotificationRepository notifications,
            ZorWalletService wallet,
            AdminActionAuditService audit,
            JsonMapper mapper,
            @Value("${payment.demo.enabled:true}") boolean demoEnabled) {
        this.bookings = bookings;
        this.history = history;
        this.profiles = profiles;
        this.availability = availability;
        this.users = users;
        this.reviews = reviews;
        this.refunds = refunds;
        this.paymentAttempts = paymentAttempts;
        this.notifications = notifications;
        this.wallet = wallet;
        this.audit = audit;
        this.mapper = mapper;
        this.demoEnabled = demoEnabled;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<ReassignmentOptionResponse> getReassignmentOptions(UserEntity actor, String reference) {
        BookingEntity b = loadBookingForParticipant(actor, reference);
        return profiles.findAllByActiveTrueOrderByDisplayNameAsc().stream()
                .filter(p -> !p.getUserId().equals(b.getDesignerId()))
                .filter(p -> availability.canReserveSlot(p.getUserId(), b.getScheduledDate(), b.getStartTime(), b.getEndTime()))
                .map(p -> {
                    UserEntity u = users.findById(p.getUserId()).orElse(null);
                    List<String> specs = parseSpecialties(p.getSpecializationsJson());
                    List<BookingReviewEntity> pubReviews = reviews == null ? List.of()
                            : reviews.findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(p.getUserId(), "PUBLISHED");
                    BigDecimal avg = pubReviews.isEmpty()
                            ? BigDecimal.ZERO
                            : BigDecimal.valueOf(pubReviews.stream().mapToInt(BookingReviewEntity::getRating).average().orElse(0))
                                    .setScale(1, RoundingMode.HALF_UP);
                    boolean lastMinuteOffer = b.getScheduledDate().equals(java.time.LocalDate.now())
                            || b.getScheduledDate().equals(java.time.LocalDate.now().plusDays(1));
                    return new ReassignmentOptionResponse(
                            p.getUserId(),
                            u == null ? null : u.getDesignerCode(),
                            p.getDisplayName(),
                            p.getCity(),
                            p.getStartingPrice(),
                            avg,
                            pubReviews.size(),
                            specs,
                            true,
                            lastMinuteOffer);
                })
                .toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingEntity resolveCustomerChoice(UserEntity customer, String reference, ReassignmentChoiceRequest request) {
        if (customer == null || !customer.getRoles().contains(UserRole.CUSTOMER)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A customer account is required.");
        }
        BookingEntity original = bookings.findByBookingReferenceForUpdate(reference)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        if (!original.getCustomerId().equals(customer.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the customer on this booking can select recovery options.");
        }
        if (!original.isReassignmentOffered()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No pending stylist cancellation recovery choice exists for this booking.");
        }

        String choice = request.choice().trim().toUpperCase(Locale.ROOT);
        BigDecimal paid = original.getPaidAdvanceAmount().add(original.getPaidBalanceAmount());

        if ("REFUND".equals(choice)) {
            if (paid.signum() <= 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "No verified advance payment is available to refund.");
            }
            String key = StringUtils.hasText(request.idempotencyKey())
                    ? request.idempotencyKey().trim()
                    : "STYLIST-CANCEL-REFUND-" + original.getBookingReference();
            if (refunds.findByBookingIdAndIdempotencyKey(original.getId(), key).isPresent()) {
                return original;
            }
            String refundMethod = StringUtils.hasText(request.refundMethod()) && "WALLET".equalsIgnoreCase(request.refundMethod())
                    ? "WALLET" : "BANK";
            UUID sourceId = paymentAttempts.findAllByBookingReferenceOrderByCreatedAtDesc(original.getBookingReference()).stream()
                    .filter(a -> "SUCCEEDED".equals(a.getStatus())).map(BookingPaymentAttemptEntity::getId).findFirst().orElse(null);

            BookingRefundEntity refund = new BookingRefundEntity(original.getId(), original.getBookingReference(),
                    original.getCustomerId(), original.getDesignerId(), paid,
                    StringUtils.hasText(request.reason()) ? request.reason().trim() : "Customer chose 100% refund after stylist cancellation",
                    customer.getId());
            refund.setPolicy(refundMethod, "STYLIST_CANCELLATION_FULL_REFUND", BigDecimal.ZERO);
            refund.attachAuditMetadata(key, sourceId, new BigDecimal("100.00"), false, false, null);
            if (demoEnabled) {
                String ref = PublicIdGenerator.generateUniqueCode("DEMO-REF", refunds::existsByProviderReference);
                refund.decide(customer.getId(), true);
                refund.markPaid(customer.getId(), ref);
                if ("WALLET".equals(refundMethod)) {
                    wallet.credit(customer.getId(), original.getBookingReference(), "REFUND", paid,
                            "Full demo advance refund after stylist cancellation");
                }
                original.markRefundCompleted(true);
            } else {
                original.markRefundStatus("REQUESTED");
            }
            refunds.save(refund);
            bookings.save(original);
            history.save(new BookingHistoryEntity(original.getId(), customer.getId(), "CUSTOMER",
                    "CUSTOMER_SELECTED_FULL_REFUND", original.getStatus(), original.getStatus(),
                    "Customer chose full advance refund (" + refund.getStatus() + ")",
                    original.getScheduledDate(), original.getStartTime(), original.getEndTime(),
                    original.getScheduledDate(), original.getStartTime(), original.getEndTime()));
            notifications.save(new UserNotificationEntity(customer.getId(), "PAYMENT",
                    "Full refund processed",
                    "Your full advance refund of ₹" + paid.toPlainString() + " for booking "
                            + original.getBookingReference() + " is " + refund.getStatus().toLowerCase(Locale.ROOT) + ".",
                    "/customer/bookings/" + original.getBookingReference(), original.getBookingReference()));
            return original;
        }

        if ("REASSIGN".equals(choice)) {
            if (!StringUtils.hasText(request.targetDesignerId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an alternative personal stylist before consenting to reassignment.");
            }
            UUID targetDesignerId;
            try {
                targetDesignerId = UUID.fromString(request.targetDesignerId().trim());
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid target stylist ID.");
            }
            if (targetDesignerId.equals(original.getDesignerId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different stylist for reassignment.");
            }
            DesignerProfileEntity targetProfile = profiles.findByUserIdForUpdate(targetDesignerId)
                    .filter(DesignerProfileEntity::isActive)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Selected replacement stylist not found or inactive."));
            UserEntity targetUser = users.findById(targetDesignerId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Selected stylist account not found."));

            availability.assertSlotAvailable(targetDesignerId, original.getScheduledDate(), original.getStartTime(), original.getEndTime(), null);
            availability.assertCustomerNoConflict(original.getCustomerId(), original.getScheduledDate(), original.getStartTime(), original.getEndTime(), original.getBookingReference(), null);

            String newRef = PublicIdGenerator.generateUniqueCode("ZV", bookings::existsByBookingReference);
            BookingEntity replacement = new BookingEntity(
                    newRef,
                    original.getCustomerId(),
                    targetDesignerId,
                    null,
                    original.getCustomerName(),
                    original.getCustomerEmail(),
                    targetProfile.getDisplayName(),
                    targetUser.getDesignerCode(),
                    original.getServiceName(),
                    original.getOccasion(),
                    original.getScheduledDate(),
                    original.getStartTime(),
                    original.getEndTime(),
                    original.getDurationMinutes(),
                    original.getAgreedAmount(),
                    original.getAdvanceAmount(),
                    original.getBalanceAmount(),
                    original.getMeetingType(),
                    original.getHubKey(),
                    original.getMeetingLocation(),
                    original.getMeetingAddress(),
                    original.getMeetingPoint(),
                    original.getShoppingBudget(),
                    original.getNotes());
            replacement.markReassignedConfirmedFrom(original);
            replacement = bookings.save(replacement);

            original.markReassignedOut(newRef);
            bookings.save(original);

            history.save(new BookingHistoryEntity(original.getId(), customer.getId(), "CUSTOMER",
                    "REASSIGNED_WITH_CONSENT", original.getStatus(), original.getStatus(),
                    "Customer consented to free reassignment to " + targetProfile.getDisplayName() + " (" + newRef + ")",
                    original.getScheduledDate(), original.getStartTime(), original.getEndTime(),
                    replacement.getScheduledDate(), replacement.getStartTime(), replacement.getEndTime()));
            history.save(new BookingHistoryEntity(replacement.getId(), customer.getId(), "CUSTOMER",
                    "REASSIGNMENT_CREATED", null, replacement.getStatus(),
                    "Free reassignment created from cancelled booking " + original.getBookingReference(),
                    null, null, null,
                    replacement.getScheduledDate(), replacement.getStartTime(), replacement.getEndTime()));

            audit.record(customer, "CUSTOMER_REASSIGNMENT_CONSENT", "BOOKING", replacement.getBookingReference(),
                    Map.of("fromBooking", original.getBookingReference(), "newStylist", targetProfile.getDisplayName()));

            notifications.save(new UserNotificationEntity(targetDesignerId, "BOOKING",
                    "Confirmed reassigned session",
                    "You have been confirmed via free customer reassignment for " + original.getCustomerName()
                            + " (" + newRef + ").",
                    "/designer/bookings/" + newRef, newRef));
            notifications.save(new UserNotificationEntity(customer.getId(), "BOOKING",
                    "Reassignment confirmed — No extra advance charged",
                    "Your session has been reassigned to " + targetProfile.getDisplayName() + " (" + newRef
                            + ") with your existing advance applied.",
                    "/customer/bookings/" + newRef, newRef));
            return replacement;
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choice must be REFUND or REASSIGN.");
    }

    private List<String> parseSpecialties(String json) {
        if (!StringUtils.hasText(json) || mapper == null) return List.of();
        try { return mapper.readValue(json, LIST_TYPE); }
        catch (Exception ignored) { return List.of(); }
    }

    private BookingEntity loadBookingForParticipant(UserEntity actor, String reference) {
        if (actor == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required.");
        BookingEntity b = bookings.findByBookingReference(reference)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        if (!b.getCustomerId().equals(actor.getId()) && !b.getDesignerId().equals(actor.getId())
                && !actor.getRoles().contains(UserRole.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized.");
        }
        return b;
    }
}
