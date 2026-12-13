package com.zorevi.booking.service;

import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.entity.BookingHistoryEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingReservationScheduler {
    private final BookingRepository bookings;
    private final BookingHistoryRepository history;
    private final UserNotificationRepository notifications;
    private final Clock clock;

    @Autowired
    public BookingReservationScheduler(BookingRepository bookings, BookingHistoryRepository history,
            UserNotificationRepository notifications) {
        this(bookings, history, notifications, Clock.systemUTC());
    }

    public BookingReservationScheduler(BookingRepository bookings, BookingHistoryRepository history,
            UserNotificationRepository notifications, Clock clock) {
        this.bookings = bookings;
        this.history = history;
        this.notifications = notifications;
        this.clock = clock == null ? Clock.systemUTC() : clock;
    }

    @Scheduled(fixedDelay = 60000L)
    @Transactional(transactionManager = "transactionManager")
    public int expireUnpaidReservations() {
        Instant now = clock.instant();
        List<BookingEntity> candidates = bookings.findAllByStatusInAndReservationExpiresAtBefore(
                List.of("PENDING_APPROVAL", "AWAITING_PAYMENT"), now);
        int expiredCount = 0;
        for (BookingEntity item : candidates) {
            BookingEntity b = bookings.findByBookingReferenceForUpdate(item.getBookingReference()).orElse(null);
            if (b == null) continue;
            // Strictly never expire confirmed or paid bookings.
            if ("CONFIRMED".equals(b.getStatus())
                    || "COMPLETED".equals(b.getStatus())
                    || b.getPaidAdvanceAmount().signum() > 0
                    || b.getPaidBalanceAmount().signum() > 0
                    || !"UNPAID".equals(b.getPaymentStatus())) {
                continue;
            }
            if (!List.of("PENDING_APPROVAL", "AWAITING_PAYMENT").contains(b.getStatus())) continue;
            if (b.getReservationExpiresAt() == null || !b.getReservationExpiresAt().isBefore(now)) continue;

            String prev = b.getStatus();
            String reason = "PENDING_APPROVAL".equals(prev)
                    ? "Reservation expired before stylist approval"
                    : "Unpaid 30% advance payment reservation expired";
            b.applyCancellation("SYSTEM", reason, "EXPIRED_RESERVATION", BigDecimal.ZERO, "NONE", false);
            bookings.save(b);
            history.save(new BookingHistoryEntity(b.getId(), null, "SYSTEM", "RESERVATION_EXPIRED",
                    prev, b.getStatus(), reason,
                    b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                    b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                    "Booking reservation expired",
                    "Booking " + b.getBookingReference() + " expired (" + reason + ") and the slot was released.",
                    "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
            expiredCount++;
        }
        return expiredCount;
    }
}
