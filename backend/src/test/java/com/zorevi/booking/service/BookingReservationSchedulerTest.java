package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class BookingReservationSchedulerTest {
    @Test
    void expiresUnpaidReservationsButNeverExpiresConfirmedPaidBookings() {
        BookingRepository bookings = mock(BookingRepository.class);
        BookingHistoryRepository history = mock(BookingHistoryRepository.class);
        UserNotificationRepository notifications = mock(UserNotificationRepository.class);

        Instant now = Instant.parse("2026-12-13T12:00:00Z");
        BookingReservationScheduler scheduler = new BookingReservationScheduler(
                bookings, history, notifications, Clock.fixed(now, ZoneOffset.UTC));

        BookingEntity unpaidExpired = new BookingEntity("ZV-EXP-1", UUID.randomUUID(), UUID.randomUUID(), null,
                "Cust", "c@test.com", "Stylist", "ZFD-1", "Styling", "Casual",
                LocalDate.now().plusDays(1), LocalTime.of(14, 0), LocalTime.of(16, 0), 120,
                new BigDecimal("1000"), new BigDecimal("300"), new BigDecimal("700"),
                "Mall", null, "Inorbit", null, null, null, null);
        unpaidExpired.transition("AWAITING_PAYMENT", null, null, true);
        unpaidExpired.setReservationExpiresAt(now.minusSeconds(60));

        BookingEntity confirmedPaid = new BookingEntity("ZV-KEEP-1", UUID.randomUUID(), UUID.randomUUID(), null,
                "Cust", "c@test.com", "Stylist", "ZFD-1", "Styling", "Casual",
                LocalDate.now().plusDays(1), LocalTime.of(16, 0), LocalTime.of(18, 0), 120,
                new BigDecimal("1000"), new BigDecimal("300"), new BigDecimal("700"),
                "Mall", null, "Inorbit", null, null, null, null);
        confirmedPaid.transition("AWAITING_PAYMENT", null, null, true);
        confirmedPaid.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);

        when(bookings.findAllByStatusInAndReservationExpiresAtBefore(any(), eq(now)))
                .thenReturn(List.of(unpaidExpired, confirmedPaid));
        when(bookings.findByBookingReferenceForUpdate("ZV-EXP-1")).thenReturn(Optional.of(unpaidExpired));
        when(bookings.findByBookingReferenceForUpdate("ZV-KEEP-1")).thenReturn(Optional.of(confirmedPaid));
        when(bookings.save(any())).thenAnswer(inv -> inv.getArgument(0));

        int count = scheduler.expireUnpaidReservations();

        assertEquals(1, count);
        assertEquals("CANCELLED", unpaidExpired.getStatus());
        assertFalse(unpaidExpired.isSlotReserved());
        assertEquals("EXPIRED_RESERVATION", unpaidExpired.getCancellationType());

        assertEquals("CONFIRMED", confirmedPaid.getStatus());
        assertTrue(confirmedPaid.isSlotReserved());
    }
}
