package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.admin.entity.DesignerPayoutEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.repository.DesignerPayoutRepository;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.catalog.service.PlatformAdminSettingService.CancellationPolicyConfig;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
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

class BookingNoShowServiceTest {
    private BookingRepository bookings;
    private BookingHistoryRepository history;
    private BookingRefundRepository refunds;
    private DesignerPayoutRepository payouts;
    private BookingPaymentAttemptRepository paymentAttempts;
    private UserNotificationRepository notifications;
    private PlatformAdminSettingService settings;
    private AdminActionAuditService audit;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        history = mock(BookingHistoryRepository.class);
        refunds = mock(BookingRefundRepository.class);
        payouts = mock(DesignerPayoutRepository.class);
        paymentAttempts = mock(BookingPaymentAttemptRepository.class);
        notifications = mock(UserNotificationRepository.class);
        settings = mock(PlatformAdminSettingService.class);
        audit = mock(AdminActionAuditService.class);

        when(settings.getCancellationPolicyConfig()).thenReturn(new CancellationPolicyConfig(10, 24, 30, false, List.of()));
        when(settings.getStandardCommissionRatePercent()).thenReturn(new BigDecimal("5"));
        when(bookings.save(any(BookingEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(payouts.save(any(DesignerPayoutEntity.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void customerNoShowRequiresCheckInAndEnforces30MinuteGraceBeforeAdminVerification() {
        Instant t0 = Instant.parse("2026-12-13T11:00:00Z");
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UUID adminId = UUID.randomUUID();
        UserEntity stylist = user(designerId, UserRole.DESIGNER);
        UserEntity admin = user(adminId, UserRole.ADMIN);

        BookingEntity booking = confirmedBooking("ZV-NS-1", customerId, designerId);
        when(bookings.findByBookingReferenceForUpdate("ZV-NS-1")).thenReturn(Optional.of(booking));
        when(payouts.findByBookingId(any())).thenReturn(Optional.empty());

        BookingNoShowService svcAtT0 = new BookingNoShowService(
                bookings, history, refunds, payouts, paymentAttempts, notifications, settings, audit,
                Clock.fixed(t0, ZoneOffset.UTC));

        // Cannot report no-show before check-in
        assertThrows(ResponseStatusException.class,
                () -> svcAtT0.reportCustomerNoShow(stylist, "ZV-NS-1", "Customer missing"));

        svcAtT0.stylistCheckIn(stylist, "ZV-NS-1");
        assertNotNull(booking.getCheckedInAt());

        svcAtT0.reportCustomerNoShow(stylist, "ZV-NS-1", "Waited at lounge");
        assertEquals("REPORTED", booking.getNoShowStatus());
        assertNotNull(booking.getNoShowGraceDeadline());

        // Cannot verify before 30 min grace elapses
        BookingNoShowService svcBefore30Min = new BookingNoShowService(
                bookings, history, refunds, payouts, paymentAttempts, notifications, settings, audit,
                Clock.fixed(t0.plusSeconds(15 * 60L), ZoneOffset.UTC));
        assertThrows(ResponseStatusException.class,
                () -> svcBefore30Min.adminVerifyCustomerNoShow(admin, "ZV-NS-1", true, false, false, "Too early"));

        // Verify AFTER 30 min -> does NOT deduct 5% commission unless explicitly approved
        BookingNoShowService svcAfter30Min = new BookingNoShowService(
                bookings, history, refunds, payouts, paymentAttempts, notifications, settings, audit,
                Clock.fixed(t0.plusSeconds(31 * 60L), ZoneOffset.UTC));
        svcAfter30Min.adminVerifyCustomerNoShow(admin, "ZV-NS-1", true, false, false, "Verified after 30 min");

        assertEquals("VERIFIED_CUSTOMER_NO_SHOW", booking.getNoShowStatus());
        verify(payouts).save(argThat(p ->
                p.getGrossAmount().compareTo(new BigDecimal("300.00")) == 0
                        && p.getCommissionAmount().compareTo(BigDecimal.ZERO) == 0
                        && p.getNetAmount().compareTo(new BigDecimal("300.00")) == 0));
    }

    private UserEntity user(UUID id, UserRole role) {
        UserEntity u = mock(UserEntity.class);
        when(u.getId()).thenReturn(id);
        when(u.getRoles()).thenReturn(Set.of(role));
        return u;
    }

    private BookingEntity confirmedBooking(String ref, UUID customerId, UUID designerId) {
        BookingEntity b = new BookingEntity(ref, customerId, designerId, null, "Customer", "c@test.com",
                "Stylist", "ZFD-1", "Styling", "Casual", LocalDate.now().plusDays(1),
                LocalTime.of(11, 0), LocalTime.of(13, 0), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, null, null);
        b.transition("AWAITING_PAYMENT", null, null, true);
        b.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);
        return b;
    }
}
