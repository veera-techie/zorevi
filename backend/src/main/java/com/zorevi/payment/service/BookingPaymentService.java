package com.zorevi.payment.service;

import com.zorevi.booking.dto.BookingDtos.BookingResponse;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.entity.BookingHistoryEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.booking.service.BookingService;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.dto.BookingPaymentDtos.*;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingPaymentService {
    private final BookingRepository bookings;
    private final BookingPaymentAttemptRepository attempts;
    private final BookingHistoryRepository history;
    private final BookingService bookingService;
    private final UserNotificationRepository notifications;
    private final String provider;
    private final boolean demoEnabled;

    public BookingPaymentService(BookingRepository bookings, BookingPaymentAttemptRepository attempts,
            BookingHistoryRepository history, BookingService bookingService,
            UserNotificationRepository notifications,
            @Value("${payment.provider:demo}") String provider,
            @Value("${payment.demo.enabled:false}") boolean demoEnabled) {
        this.bookings = bookings; this.attempts = attempts; this.history = history;
        this.bookingService = bookingService; this.notifications = notifications; this.provider = provider.trim().toLowerCase(Locale.ROOT);
        this.demoEnabled = demoEnabled;
    }

    @Transactional(transactionManager = "transactionManager")
    public PaymentAttemptResponse createIntent(UserEntity customer, String reference, CreateIntentRequest request) {
        requireCustomer(customer);
        BookingEntity booking = customerBookingForUpdate(customer, reference);
        String stage = clean(request.stage()).toUpperCase(Locale.ROOT);
        BigDecimal due;
        if ("ADVANCE".equals(stage)) {
            requireState(booking, "AWAITING_PAYMENT");
            due = booking.getAdvanceAmount().subtract(booking.getPaidAdvanceAmount());
        } else if ("BALANCE".equals(stage)) {
            if (!List.of("CONFIRMED", "COMPLETED").contains(booking.getStatus())) conflict("The balance is payable after the booking is confirmed.");
            due = booking.getBalanceAmount().subtract(booking.getPaidBalanceAmount());
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment stage must be ADVANCE or BALANCE.");
        }
        if (due.signum() <= 0) conflict("There is no amount due for this payment stage.");
        if (!"demo".equals(provider)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "No live checkout adapter is configured for payment provider '" + provider + "'.");
        }
        if ("demo".equals(provider) && !demoEnabled) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Demo payments are disabled and no live payment provider is configured.");
        BookingPaymentAttemptEntity pending = attempts
                .findFirstByBookingIdAndPaymentStageAndStatusOrderByCreatedAtDesc(booking.getId(), stage, "PENDING")
                .orElse(null);
        if (pending != null) return response(pending);
        String method = clean(request.paymentMethod());
        if (method != null) method = method.toUpperCase(Locale.ROOT).replace('-', '_').replace(' ', '_');
        BookingPaymentAttemptEntity attempt = attempts.save(new BookingPaymentAttemptEntity(booking.getId(), reference,
                customer.getId(), stage, due, provider, method));
        return response(attempt);
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<PaymentAttemptResponse> list(UserEntity customer, String reference) {
        requireCustomer(customer);
        customerBooking(customer, reference);
        return attempts.findAllByBookingReferenceOrderByCreatedAtDesc(reference).stream().map(this::response).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public PaymentResultResponse completeDemo(UserEntity customer, UUID attemptId, String outcome) {
        requireCustomer(customer);
        if (!demoEnabled || !"demo".equals(provider)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The booking payment simulator is disabled.");
        BookingPaymentAttemptEntity attempt = attempts.findByIdForUpdate(attemptId).orElseThrow(this::attemptNotFound);
        if (!attempt.getCustomerId().equals(customer.getId())) throw attemptNotFound();
        if (!"demo".equals(attempt.getProvider())) conflict("This payment attempt does not use the demo provider.");
        return applyResult(attempt, outcome, attempt.getAmount(), attempt.getCurrency(), "DEMO-" + UUID.randomUUID(), true);
    }

    @Transactional(transactionManager = "transactionManager")
    public PaymentResultResponse handleProviderResult(String providerName, ProviderWebhookRequest result) {
        if ("demo".equalsIgnoreCase(providerName)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Demo results use the separate demo completion route.");
        UUID attemptId;
        try { attemptId = UUID.fromString(result.paymentAttemptId()); }
        catch (IllegalArgumentException exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment attempt id."); }
        BookingPaymentAttemptEntity attempt = attempts.findByIdForUpdate(attemptId).orElseThrow(this::attemptNotFound);
        if (!attempt.getProvider().equalsIgnoreCase(providerName)) throw attemptNotFound();
        if (!StringUtils.hasText(result.eventId()) || result.amount() == null || attempt.getAmount().compareTo(result.amount()) != 0
                || !attempt.getCurrency().equalsIgnoreCase(result.currency()) || !StringUtils.hasText(result.transactionReference())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment result does not match the server-created payment attempt.");
        }
        return applyResult(attempt, result.status(), result.amount(), result.currency(), result.eventId(), false, result.transactionReference());
    }

    private PaymentResultResponse applyResult(BookingPaymentAttemptEntity attempt, String rawOutcome,
            BigDecimal resultAmount, String currency, String eventId, boolean demo) {
        return applyResult(attempt, rawOutcome, resultAmount, currency, eventId, demo, eventId);
    }

    private PaymentResultResponse applyResult(BookingPaymentAttemptEntity attempt, String rawOutcome,
            BigDecimal resultAmount, String currency, String eventId, boolean demo, String transactionReference) {
        String outcome = rawOutcome == null ? "" : rawOutcome.trim().toUpperCase(Locale.ROOT);
        if (!List.of("SUCCESS", "SUCCEEDED", "FAILED").contains(outcome)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment result must be SUCCESS, SUCCEEDED, or FAILED.");
        if (resultAmount == null || attempt.getAmount().compareTo(resultAmount) != 0
                || !attempt.getCurrency().equalsIgnoreCase(currency == null ? "" : currency)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment amount or currency does not match the payment attempt.");
        }
        if (!"PENDING".equals(attempt.getStatus())) {
            if (eventId != null && eventId.equals(attempt.getProviderEventId())) {
                BookingEntity alreadyProcessed = bookings.findById(attempt.getBookingId()).orElseThrow(this::attemptNotFound);
                return new PaymentResultResponse(demo, response(attempt), bookingService.response(alreadyProcessed));
            }
            conflict("This payment attempt has already been finalized.");
        }
        BookingEntity booking = bookings.findByBookingReferenceForUpdate(attempt.getBookingReference()).orElseThrow(this::attemptNotFound);
        if ("FAILED".equals(outcome)) {
            attempt.fail(eventId, transactionReference);
            attempts.save(attempt);
            history.save(new BookingHistoryEntity(booking.getId(), null, "SYSTEM", "PAYMENT_FAILED", booking.getStatus(), booking.getStatus(),
                    attempt.getPaymentStage() + " payment attempt failed", booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime(),
                    booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime()));
            return new PaymentResultResponse(demo, response(attempt), bookingService.response(booking));
        }

        String previousStatus = booking.getStatus();
        boolean bookingStillPayable = "ADVANCE".equals(attempt.getPaymentStage())
                ? "AWAITING_PAYMENT".equals(booking.getStatus())
                : List.of("CONFIRMED", "COMPLETED").contains(booking.getStatus());
        BigDecimal stageDue = "ADVANCE".equals(attempt.getPaymentStage())
                ? booking.getAdvanceAmount().subtract(booking.getPaidAdvanceAmount())
                : booking.getBalanceAmount().subtract(booking.getPaidBalanceAmount());
        if (!bookingStillPayable || stageDue.compareTo(attempt.getAmount()) != 0) {
            attempt.verify(eventId, transactionReference);
            booking.recordPaymentRequiringRefund(attempt.getPaymentStage(), attempt.getAmount());
            attempts.save(attempt);
            bookings.save(booking);
            history.save(new BookingHistoryEntity(booking.getId(), null, "SYSTEM", "PAYMENT_VERIFIED_REFUND_REQUIRED",
                    previousStatus, previousStatus, "Verified payment arrived after the booking state or amount due changed; refund reconciliation is required.",
                    booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime(), booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime()));
            notifications.save(new UserNotificationEntity(booking.getCustomerId(), "PAYMENT", "Payment attempt failed",
                    "Payment for booking " + booking.getBookingReference() + " was not completed.", "/customer/bookings/" + booking.getBookingReference(), booking.getBookingReference()));
            return new PaymentResultResponse(demo, response(attempt), bookingService.response(booking));
        }
        attempt.verify(eventId, transactionReference);
        boolean stageComplete = true;
        booking.recordVerifiedPayment(attempt.getPaymentStage(), attempt.getAmount(), stageComplete, stageComplete);
        attempts.save(attempt);
        bookings.save(booking);
        history.save(new BookingHistoryEntity(booking.getId(), null, "SYSTEM",
                "ADVANCE".equals(attempt.getPaymentStage()) ? "ADVANCE_PAYMENT_VERIFIED" : "BALANCE_PAYMENT_VERIFIED",
                previousStatus,
                booking.getStatus(), "Verified " + attempt.getPaymentStage().toLowerCase(Locale.ROOT) + " payment " + transactionReference,
                booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime(), booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime()));
        UUID recipient = "ADVANCE".equals(attempt.getPaymentStage()) ? booking.getDesignerId() : booking.getDesignerId();
        notifications.save(new UserNotificationEntity(booking.getCustomerId(), "PAYMENT", "Payment verified",
                attempt.getPaymentStage().toLowerCase(Locale.ROOT) + " payment verified for booking " + booking.getBookingReference() + ".",
                "/customer/bookings/" + booking.getBookingReference(), booking.getBookingReference()));
        notifications.save(new UserNotificationEntity(recipient, "PAYMENT", "Customer payment received",
                attempt.getPaymentStage().toLowerCase(Locale.ROOT) + " payment verified for booking " + booking.getBookingReference() + ".",
                "/designer/bookings/" + booking.getBookingReference(), booking.getBookingReference()));
        return new PaymentResultResponse(demo, response(attempt), bookingService.response(booking));
    }

    private PaymentAttemptResponse response(BookingPaymentAttemptEntity attempt) {
        return new PaymentAttemptResponse(attempt.getId(), attempt.getBookingReference(), attempt.getPaymentStage(),
                attempt.getAmount(), attempt.getCurrency(), attempt.getProvider(), attempt.getPaymentMethod(),
                attempt.getStatus(), attempt.getTransactionReference(), attempt.getCreatedAt(), attempt.getVerifiedAt());
    }
    private BookingEntity customerBooking(UserEntity user, String reference) {
        BookingEntity booking = bookings.findByBookingReference(reference).orElseThrow(this::attemptNotFound);
        if (!booking.getCustomerId().equals(user.getId())) throw attemptNotFound();
        return booking;
    }
    private BookingEntity customerBookingForUpdate(UserEntity user, String reference) {
        BookingEntity booking = bookings.findByBookingReferenceForUpdate(reference).orElseThrow(this::attemptNotFound);
        if (!booking.getCustomerId().equals(user.getId())) throw attemptNotFound();
        return booking;
    }
    private void requireCustomer(UserEntity user) { if (user == null || !user.getRoles().contains(UserRole.CUSTOMER)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A customer account is required for booking payments."); }
    private void requireState(BookingEntity booking, String expected) { if (!expected.equals(booking.getStatus())) conflict("The booking is not ready for this payment stage."); }
    private void conflict(String message) { throw new ResponseStatusException(HttpStatus.CONFLICT, message); }
    private ResponseStatusException attemptNotFound() { return new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment attempt or booking not found."); }
    private String clean(String value) { return StringUtils.hasText(value) ? value.trim() : ""; }
}
