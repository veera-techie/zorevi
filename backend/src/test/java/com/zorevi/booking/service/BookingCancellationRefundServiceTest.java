package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.booking.dto.BookingDtos.CancelRequest;
import com.zorevi.booking.dto.BookingDtos.CancellationEligibilityResponse;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.catalog.service.PlatformAdminSettingService.CancellationPolicyConfig;
import com.zorevi.catalog.service.PlatformAdminSettingService.RefundTier;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class BookingCancellationRefundServiceTest {
    private BookingRepository bookings;
    private BookingHistoryRepository history;
    private BookingRefundRepository refunds;
    private BookingPaymentAttemptRepository paymentAttempts;
    private UserNotificationRepository notifications;
    private PlatformAdminSettingService settings;
    private ZorWalletService wallet;
    private AdminActionAuditService audit;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        history = mock(BookingHistoryRepository.class);
        refunds = mock(BookingRefundRepository.class);
        paymentAttempts = mock(BookingPaymentAttemptRepository.class);
        notifications = mock(UserNotificationRepository.class);
        settings = mock(PlatformAdminSettingService.class);
        wallet = mock(ZorWalletService.class);
        audit = mock(AdminActionAuditService.class);

        when(settings.getCancellationPolicyConfig()).thenReturn(
                new CancellationPolicyConfig(10, 24, 30, false, List.of()));
        when(bookings.save(any(BookingEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(refunds.save(any(BookingRefundEntity.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void gracePeriodApplies100PercentRefundForBookingWithin24Hours() {
        Instant paidAt = Instant.parse("2026-12-13T10:00:00Z");
        Instant now = paidAt.plusSeconds(5 * 60L); // 5 min after advance payment
        Clock fixedClock = Clock.fixed(now, ZoneOffset.UTC);
        var service = new BookingCancellationRefundService(
                bookings, history, refunds, paymentAttempts, notifications, settings, wallet, audit, true, fixedClock);

        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity customer = user(customerId, UserRole.CUSTOMER);
        // Appointment within 24 hours (same day / next hours)
        BookingEntity booking = paidBooking("ZV-SHORT-1", customerId, designerId, LocalDate.now(), LocalTime.of(22, 0), paidAt);
        when(bookings.findByBookingReferenceForUpdate("ZV-SHORT-1")).thenReturn(Optional.of(booking));
        when(bookings.findByBookingReference("ZV-SHORT-1")).thenReturn(Optional.of(booking));
        when(refunds.findAllByBookingId(booking.getId())).thenReturn(List.of());
        when(paymentAttempts.findAllByBookingReferenceOrderByCreatedAtDesc("ZV-SHORT-1")).thenReturn(List.of());

        CancellationEligibilityResponse elig = service.getEligibility(customer, "ZV-SHORT-1");
        assertTrue(elig.withinGracePeriod());
        assertEquals(new BigDecimal("300.00"), elig.expectedRefundAmount());

        BookingEntity cancelled = service.cancel(customer, "ZV-SHORT-1",
                new CancelRequest("Emergency change", "WALLET", "idem-1", false), null);

        assertEquals("CANCELLED", cancelled.getStatus());
        assertEquals("CUSTOMER_GRACE_PERIOD", cancelled.getCancellationType());
        assertEquals("REFUNDED", cancelled.getPaymentStatus());
        assertEquals("PAID", cancelled.getRefundStatus());
        verify(wallet).credit(eq(customerId), eq("ZV-SHORT-1"), eq("REFUND"), eq(new BigDecimal("300.00")), any());
    }

    @Test
    void cancellationExactlyAtDeadlineSucceedsWhileOneSecondAfterFallsBackToStandardPolicy() {
        Instant paidAt = Instant.parse("2026-12-13T10:00:00Z");
        Instant deadline = paidAt.plusSeconds(600L);

        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity customer = user(customerId, UserRole.CUSTOMER);

        // At exact deadline (10m 00s) -> within grace period
        BookingCancellationRefundService atDeadlineSvc = new BookingCancellationRefundService(
                bookings, history, refunds, paymentAttempts, notifications, settings, wallet, audit, true,
                Clock.fixed(deadline, ZoneOffset.UTC));
        BookingEntity atDeadlineBooking = paidBooking("ZV-EDGE-1", customerId, designerId,
                LocalDate.now().plusDays(3), LocalTime.of(14, 0), paidAt);
        when(bookings.findByBookingReferenceForUpdate("ZV-EDGE-1")).thenReturn(Optional.of(atDeadlineBooking));
        when(refunds.findAllByBookingId(any())).thenReturn(List.of());
        when(paymentAttempts.findAllByBookingReferenceOrderByCreatedAtDesc("ZV-EDGE-1")).thenReturn(List.of());

        BookingEntity resAt = atDeadlineSvc.cancel(customer, "ZV-EDGE-1", new CancelRequest("At deadline"), null);
        assertEquals("CUSTOMER_GRACE_PERIOD", resAt.getCancellationType());
        assertEquals("PAID", resAt.getRefundStatus());

        // 1 second after deadline -> standard policy applies (with configured 50% tier)
        when(settings.getCancellationPolicyConfig()).thenReturn(new CancellationPolicyConfig(
                10, 24, 30, false, List.of(new RefundTier(24, null, new BigDecimal("50"), "Admin Tier"))));
        BookingCancellationRefundService afterDeadlineSvc = new BookingCancellationRefundService(
                bookings, history, refunds, paymentAttempts, notifications, settings, wallet, audit, true,
                Clock.fixed(deadline.plusSeconds(1), ZoneOffset.UTC));
        BookingEntity afterBooking = paidBooking("ZV-EDGE-2", customerId, designerId,
                LocalDate.now().plusDays(3), LocalTime.of(14, 0), paidAt);
        when(bookings.findByBookingReferenceForUpdate("ZV-EDGE-2")).thenReturn(Optional.of(afterBooking));

        BookingEntity resAfter = afterDeadlineSvc.cancel(customer, "ZV-EDGE-2", new CancelRequest("After deadline"), null);
        assertEquals("CUSTOMER_STANDARD", resAfter.getCancellationType());
        assertEquals(new BigDecimal("50"), resAfter.getCancellationPolicyPercent());
        assertEquals("REQUESTED", resAfter.getRefundStatus());
    }

    @Test
    void duplicateCancellationWithSameIdempotencyKeyIsSafeAndWithoutKeyThrowsConflict() {
        Instant paidAt = Instant.parse("2026-12-13T10:00:00Z");
        BookingCancellationRefundService svc = new BookingCancellationRefundService(
                bookings, history, refunds, paymentAttempts, notifications, settings, wallet, audit, true,
                Clock.fixed(paidAt.plusSeconds(120), ZoneOffset.UTC));

        UUID customerId = UUID.randomUUID();
        UserEntity customer = user(customerId, UserRole.CUSTOMER);
        BookingEntity booking = paidBooking("ZV-IDEM-1", customerId, UUID.randomUUID(),
                LocalDate.now().plusDays(2), LocalTime.of(12, 0), paidAt);
        booking.applyCancellation("CUSTOMER", "Already cancelled", "CUSTOMER_GRACE_PERIOD",
                new BigDecimal("100.00"), "PAID", false);

        when(bookings.findByBookingReferenceForUpdate("ZV-IDEM-1")).thenReturn(Optional.of(booking));
        when(refunds.findByBookingIdAndIdempotencyKey(booking.getId(), "idem-replay"))
                .thenReturn(Optional.of(new BookingRefundEntity(booking.getId(), "ZV-IDEM-1", customerId,
                        booking.getDesignerId(), new BigDecimal("300.00"), "Grace", customerId)));

        BookingEntity replayed = svc.cancel(customer, "ZV-IDEM-1", new CancelRequest("Retry"), "idem-replay");
        assertEquals("CANCELLED", replayed.getStatus());
        verify(refunds, never()).save(any());

        ResponseStatusException dup = assertThrows(ResponseStatusException.class,
                () -> svc.cancel(customer, "ZV-IDEM-1", new CancelRequest("Second click"), "new-key"));
        assertEquals(409, dup.getStatusCode().value());
    }

    @Test
    void stylistCancellationOffersCustomerChoiceWithoutAutoReassign() {
        Instant paidAt = Instant.parse("2026-12-13T10:00:00Z");
        BookingCancellationRefundService svc = new BookingCancellationRefundService(
                bookings, history, refunds, paymentAttempts, notifications, settings, wallet, audit, true,
                Clock.fixed(paidAt.plusSeconds(3600), ZoneOffset.UTC));

        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity stylist = user(designerId, UserRole.DESIGNER);
        BookingEntity booking = paidBooking("ZV-STY-1", customerId, designerId,
                LocalDate.now().plusDays(2), LocalTime.of(15, 0), paidAt);
        when(bookings.findByBookingReferenceForUpdate("ZV-STY-1")).thenReturn(Optional.of(booking));

        BookingEntity result = svc.cancel(stylist, "ZV-STY-1", new CancelRequest("Personal emergency"), null);

        assertEquals("STYLIST_CANCELLED", result.getCancellationType());
        assertTrue(result.isReassignmentOffered());
        assertEquals("CHOICE_PENDING", result.getRefundStatus());
        verify(refunds, never()).save(any());
    }

    private UserEntity user(UUID id, UserRole role) {
        UserEntity u = mock(UserEntity.class);
        when(u.getId()).thenReturn(id);
        when(u.getRoles()).thenReturn(Set.of(role));
        return u;
    }

    private BookingEntity paidBooking(String ref, UUID customerId, UUID designerId,
            LocalDate date, LocalTime time, Instant paidAt) {
        BookingEntity b = new BookingEntity(ref, customerId, designerId, null, "Customer", "cust@test.com",
                "Stylist", "ZFD-1", "Wedding Edit", "Wedding", date, time, time.plusHours(2), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, null, null);
        b.transition("AWAITING_PAYMENT", null, null, true);
        b.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);
        b.setGraceWindowForTest(paidAt, paidAt.plusSeconds(600L));
        return b;
    }
}
