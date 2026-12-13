package com.zorevi.payment.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.booking.service.BookingService;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.catalog.service.PlatformAdminSettingService.CancellationPolicyConfig;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.dto.BookingPaymentDtos.*;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class BookingPaymentServiceTest {
    private BookingRepository bookings;
    private BookingPaymentAttemptRepository attempts;
    private BookingHistoryRepository history;
    private BookingService bookingService;
    private UserNotificationRepository notifications;
    private PlatformAdminSettingService settings;
    private BookingPaymentService service;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        attempts = mock(BookingPaymentAttemptRepository.class);
        history = mock(BookingHistoryRepository.class);
        bookingService = mock(BookingService.class);
        notifications = mock(UserNotificationRepository.class);
        settings = mock(PlatformAdminSettingService.class);
        when(settings.getCancellationPolicyConfig()).thenReturn(new CancellationPolicyConfig(10, 24, 30, false, List.of()));
        when(bookings.save(any(BookingEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(attempts.save(any(BookingPaymentAttemptEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new BookingPaymentService(bookings, attempts, history, bookingService, notifications, settings, "demo", true);
    }

    @Test
    void failedPaymentNeverStartsTenMinuteGracePeriodWhileSuccessfulAdvanceStartsIt() {
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity customer = mock(UserEntity.class);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));

        BookingEntity booking = new BookingEntity("ZV-PAY-1", customerId, designerId, null, "Cust", "c@test.com",
                "Stylist", "ZFD-1", "Wedding", "Wedding", LocalDate.now().plusDays(1),
                LocalTime.of(10, 0), LocalTime.of(12, 0), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, null, null);
        booking.transition("AWAITING_PAYMENT", null, null, true);

        BookingPaymentAttemptEntity failedAttempt = new BookingPaymentAttemptEntity(
                booking.getId(), "ZV-PAY-1", customerId, "ADVANCE", new BigDecimal("300.00"), "demo", "PAYFLOW");
        when(attempts.findByIdForUpdate(any())).thenReturn(Optional.of(failedAttempt));
        when(bookings.findByBookingReferenceForUpdate("ZV-PAY-1")).thenReturn(Optional.of(booking));

        service.completeDemo(customer, UUID.randomUUID(), "FAILED");
        assertNull(booking.getAdvancePaidAt());
        assertNull(booking.getCancellationGraceDeadline());
        assertEquals("AWAITING_PAYMENT", booking.getStatus());

        BookingPaymentAttemptEntity successAttempt = new BookingPaymentAttemptEntity(
                booking.getId(), "ZV-PAY-1", customerId, "ADVANCE", new BigDecimal("300.00"), "demo", "PAYFLOW");
        when(attempts.findByIdForUpdate(any())).thenReturn(Optional.of(successAttempt));
        PaymentResultResponse res = service.completeDemo(customer, UUID.randomUUID(), "SUCCESS");

        assertTrue(res.demoMode());
        assertEquals("DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED", res.notice());
        assertEquals("CONFIRMED", booking.getStatus());
        assertEquals("ADVANCE_PAID", booking.getPaymentStatus());
        assertNotNull(booking.getAdvancePaidAt());
        assertNotNull(booking.getCancellationGraceDeadline());
        assertEquals(booking.getAdvancePaidAt().plusSeconds(600L), booking.getCancellationGraceDeadline());
    }

    @Test
    void rejectsDuplicateAdvanceIntentAndMismatchedWebhookAmount() {
        UUID customerId = UUID.randomUUID();
        UserEntity customer = mock(UserEntity.class);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));

        BookingEntity booking = new BookingEntity("ZV-PAY-2", customerId, UUID.randomUUID(), null, "Cust", "c@test.com",
                "Stylist", "ZFD-1", "Wedding", "Wedding", LocalDate.now().plusDays(1),
                LocalTime.of(10, 0), LocalTime.of(12, 0), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, null, null);
        booking.transition("AWAITING_PAYMENT", null, null, true);
        booking.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);
        when(bookings.findByBookingReferenceForUpdate("ZV-PAY-2")).thenReturn(Optional.of(booking));

        assertThrows(ResponseStatusException.class,
                () -> service.createIntent(customer, "ZV-PAY-2", new CreateIntentRequest("ADVANCE", "UPI"), null));

        BookingPaymentAttemptEntity pending = new BookingPaymentAttemptEntity(
                booking.getId(), "ZV-PAY-2", customerId, "BALANCE", new BigDecimal("700.00"), "razorpay", "UPI");
        UUID attemptId = UUID.randomUUID();
        when(attempts.findByIdForUpdate(attemptId)).thenReturn(Optional.of(pending));
        assertThrows(ResponseStatusException.class,
                () -> service.handleProviderResult("razorpay", new ProviderWebhookRequest(
                        "evt-1", attemptId.toString(), "SUCCEEDED", new BigDecimal("100.00"), "INR", "TX-1")));
    }
}
