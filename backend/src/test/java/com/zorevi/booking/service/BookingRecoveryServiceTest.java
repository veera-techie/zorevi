package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.booking.dto.BookingDtos.ReassignmentChoiceRequest;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.dashboard.repository.BookingReviewRepository;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class BookingRecoveryServiceTest {
    private BookingRepository bookings;
    private BookingHistoryRepository history;
    private DesignerProfileRepository profiles;
    private DesignerAvailabilityService availability;
    private UserRepository users;
    private BookingReviewRepository reviews;
    private BookingRefundRepository refunds;
    private BookingPaymentAttemptRepository paymentAttempts;
    private UserNotificationRepository notifications;
    private ZorWalletService wallet;
    private AdminActionAuditService audit;
    private BookingRecoveryService service;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        history = mock(BookingHistoryRepository.class);
        profiles = mock(DesignerProfileRepository.class);
        availability = mock(DesignerAvailabilityService.class);
        users = mock(UserRepository.class);
        reviews = mock(BookingReviewRepository.class);
        refunds = mock(BookingRefundRepository.class);
        paymentAttempts = mock(BookingPaymentAttemptRepository.class);
        notifications = mock(UserNotificationRepository.class);
        wallet = mock(ZorWalletService.class);
        audit = mock(AdminActionAuditService.class);

        when(bookings.save(any(BookingEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(refunds.save(any())).thenAnswer(inv -> inv.getArgument(0));
        service = new BookingRecoveryService(
                bookings, history, profiles, availability, users, reviews, refunds,
                paymentAttempts, notifications, wallet, audit, JsonMapper.builder().build(), true);
    }

    @Test
    void explicitCustomerConsentCreatesConfirmedReassignmentPreservingAdvance() {
        UUID customerId = UUID.randomUUID();
        UUID oldDesignerId = UUID.randomUUID();
        UUID newDesignerId = UUID.randomUUID();

        UserEntity customer = mock(UserEntity.class);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));

        UserEntity newDesignerUser = mock(UserEntity.class);
        when(newDesignerUser.getDesignerCode()).thenReturn("ZFD-NEW");

        DesignerProfileEntity targetProfile = new DesignerProfileEntity(
                newDesignerId, null, "Rohan Kapoor", "Menswear Stylist", "9999999999",
                "Hyderabad", "Hyderabad", "4 years", "[]", "[]", new BigDecimal("999.00"), null, Instant.now());

        BookingEntity cancelledOriginal = new BookingEntity("ZV-ORIG-1", customerId, oldDesignerId, null,
                "Ananya", "ananya@test.com", "Aarohi", "ZFD-OLD", "Wedding Edit", "Wedding",
                LocalDate.now().plusDays(2), LocalTime.of(14, 0), LocalTime.of(16, 0), 120,
                new BigDecimal("1000.00"), new BigDecimal("300.00"), new BigDecimal("700.00"),
                "Mall", null, "Inorbit", null, null, null, null);
        cancelledOriginal.transition("AWAITING_PAYMENT", null, null, true);
        cancelledOriginal.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);
        cancelledOriginal.applyCancellation("DESIGNER", "Stylist emergency", "STYLIST_CANCELLED",
                new BigDecimal("100.00"), "CHOICE_PENDING", true);

        when(bookings.findByBookingReferenceForUpdate("ZV-ORIG-1")).thenReturn(Optional.of(cancelledOriginal));
        when(profiles.findByUserIdForUpdate(newDesignerId)).thenReturn(Optional.of(targetProfile));
        when(users.findById(newDesignerId)).thenReturn(Optional.of(newDesignerUser));

        BookingEntity replacement = service.resolveCustomerChoice(customer, "ZV-ORIG-1",
                new ReassignmentChoiceRequest("REASSIGN", newDesignerId.toString(), "Consent to Rohan", null, "BANK"));

        assertEquals(newDesignerId, replacement.getDesignerId());
        assertEquals("CONFIRMED", replacement.getStatus());
        assertEquals("ADVANCE_PAID", replacement.getPaymentStatus());
        assertEquals(new BigDecimal("300.00"), replacement.getPaidAdvanceAmount());
        assertEquals("ZV-ORIG-1", replacement.getReassignedFromReference());
        assertFalse(cancelledOriginal.isReassignmentOffered());
        assertEquals("REASSIGNED", cancelledOriginal.getRefundStatus());
    }
}
