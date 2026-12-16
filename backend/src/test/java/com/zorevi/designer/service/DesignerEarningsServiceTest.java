package com.zorevi.designer.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.repository.DesignerPayoutRepository;
import com.zorevi.admin.service.AdminOperationsService;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class DesignerEarningsServiceTest {
    @Test
    void calculatesFivePercentCommissionAndSeparatesAvailablePendingAndHeld() {
        BookingRepository bookings = mock(BookingRepository.class);
        DesignerPayoutRepository payouts = mock(DesignerPayoutRepository.class);
        BookingRefundRepository refunds = mock(BookingRefundRepository.class);
        PlatformAdminSettingService settings = mock(PlatformAdminSettingService.class);
        AdminOperationsService ops = mock(AdminOperationsService.class);

        when(settings.getStandardCommissionRatePercent()).thenReturn(new BigDecimal("5"));

        UUID stylistId = UUID.randomUUID();
        UserEntity stylist = mock(UserEntity.class);
        when(stylist.getId()).thenReturn(stylistId);
        when(stylist.getRoles()).thenReturn(Set.of(UserRole.PERSONAL_STYLIST));

        // 1. Completed + Fully Paid -> Available (Gross 1000, 5% = 50, Net = 950)
        BookingEntity settled = new BookingEntity("ZV-EARN-1", UUID.randomUUID(), stylistId, null,
                "Customer 1", "c1@test.com", "Aarohi", "ZFD-1", "Wedding", "Wedding",
                LocalDate.now().minusDays(2), LocalTime.of(10, 0), LocalTime.of(12, 0), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, "Up to 50000", null);
        settled.transition("AWAITING_PAYMENT", null, null, true);
        settled.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);
        settled.transition("COMPLETED", null, null, false);
        settled.recordVerifiedPayment("BALANCE", new BigDecimal("700.00"), false, true, 10);

        // 2. Confirmed with Advance Only -> Pending (300 - 5% = 285)
        BookingEntity pendingBalance = new BookingEntity("ZV-EARN-2", UUID.randomUUID(), stylistId, null,
                "Customer 2", "c2@test.com", "Aarohi", "ZFD-1", "Casual", "Casual",
                LocalDate.now().plusDays(1), LocalTime.of(14, 0), LocalTime.of(16, 0), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, null, null);
        pendingBalance.transition("AWAITING_PAYMENT", null, null, true);
        pendingBalance.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);

        when(bookings.findAllByDesignerIdOrderByCreatedAtDesc(stylistId)).thenReturn(List.of(settled, pendingBalance));
        when(payouts.findAllByDesignerIdOrderByCreatedAtDesc(stylistId)).thenReturn(List.of());
        when(refunds.findAllByBookingId(any())).thenReturn(List.of());

        DesignerEarningsService svc = new DesignerEarningsService(bookings, payouts, refunds, settings, ops);
        var summary = svc.getSummary(stylist);

        assertEquals(1, summary.totalCompletedBookings());
        assertEquals(new BigDecimal("1000.00"), summary.grossServiceEarnings());
        assertEquals(new BigDecimal("50.00"), summary.zoreviCommissionAmount());
        assertEquals(new BigDecimal("950.00"), summary.netStylistEarnings());
        assertEquals(new BigDecimal("950.00"), summary.availableEarnings());
        assertEquals(new BigDecimal("285.00"), summary.pendingEarnings());
        assertEquals(new BigDecimal("0.00"), summary.heldEarnings());

        // Non-stylist rejected cleanly
        UserEntity customer = mock(UserEntity.class);
        when(customer.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));
        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class, () -> svc.getSummary(customer));
        assertEquals(403, forbidden.getStatusCode().value());
    }
}
