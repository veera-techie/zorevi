package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.booking.dto.BookingDtos.RescheduleDecisionRequest;
import com.zorevi.booking.dto.BookingDtos.RescheduleRequest;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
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

class BookingWorkflowIntegrityTest {
    private BookingRepository bookings;
    private BookingHistoryRepository history;
    private UserRepository users;
    private DesignerProfileRepository profiles;
    private DesignerServiceRepository services;
    private DesignerAvailabilityService availability;
    private UserNotificationRepository notifications;
    private BookingRefundRepository refunds;
    private BookingService service;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        history = mock(BookingHistoryRepository.class);
        users = mock(UserRepository.class);
        profiles = mock(DesignerProfileRepository.class);
        services = mock(DesignerServiceRepository.class);
        availability = mock(DesignerAvailabilityService.class);
        notifications = mock(UserNotificationRepository.class);
        refunds = mock(BookingRefundRepository.class);

        when(bookings.save(any(BookingEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new BookingService(bookings, history, users, profiles, services, availability, notifications, refunds);
    }

    @Test
    void reschedulingUpdatesSlotOnlyAfterApprovalAndDoesNotResetGraceDeadline() {
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity customer = user(customerId, UserRole.CUSTOMER);
        UserEntity stylist = user(designerId, UserRole.DESIGNER);

        BookingEntity b = new BookingEntity("ZV-RES-1", customerId, designerId, null, "Customer", "c@test.com",
                "Stylist", "ZFD-1", "Styling", "Casual", LocalDate.now().plusDays(3),
                LocalTime.of(10, 0), LocalTime.of(12, 0), 120,
                new BigDecimal("1000"), new BigDecimal("300"), new BigDecimal("700"),
                "Mall", null, "Inorbit", null, null, null, null);
        b.transition("AWAITING_PAYMENT", null, null, true);
        Instant originalPaidAt = Instant.parse("2026-12-13T09:00:00Z");
        Instant originalDeadline = originalPaidAt.plusSeconds(600L);
        b.recordVerifiedPayment("ADVANCE", new BigDecimal("300"), true, false, 10);
        b.setGraceWindowForTest(originalPaidAt, originalDeadline);

        when(bookings.findByBookingReferenceForUpdate("ZV-RES-1")).thenReturn(Optional.of(b));
        when(profiles.findByUserIdForUpdate(designerId)).thenReturn(Optional.of(
                new DesignerProfileEntity(designerId, null, "Stylist", "Stylist", "999", "Hyd", "Hyd", "2y", "[]", "[]", BigDecimal.TEN, null, Instant.now())));

        LocalDate targetDate = LocalDate.now().plusDays(4);
        service.requestReschedule(customer, "ZV-RES-1", new RescheduleRequest(targetDate, "15:00", "Need afternoon"));

        // Slot not mutated before stylist approval
        assertEquals(LocalTime.of(10, 0), b.getStartTime());
        assertEquals("REQUESTED", b.getRescheduleStatus());

        service.decideReschedule(stylist, "ZV-RES-1", new RescheduleDecisionRequest(true, "Confirmed"));

        assertEquals(targetDate, b.getScheduledDate());
        assertEquals(LocalTime.of(15, 0), b.getStartTime());
        assertEquals("APPROVED", b.getRescheduleStatus());
        assertEquals(originalPaidAt, b.getAdvancePaidAt());
        assertEquals(originalDeadline, b.getCancellationGraceDeadline());
    }

    @Test
    void selectingStylistFromMultiStylistGroupAtomicallyClosesAlternatives() {
        UUID groupId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        UUID d1 = UUID.randomUUID();
        UUID d2 = UUID.randomUUID();
        UserEntity customer = user(customerId, UserRole.CUSTOMER);

        BookingEntity chosen = new BookingEntity("ZV-GRP-1", customerId, d1, null, "Cust", "c@test.com",
                "Stylist 1", "ZFD-1", "Styling", "Wedding", LocalDate.now().plusDays(5),
                LocalTime.of(11, 0), LocalTime.of(13, 0), 120,
                new BigDecimal("1000"), new BigDecimal("300"), new BigDecimal("700"),
                "Mall", null, "Inorbit", null, null, null, null);
        chosen.setBookingGroupId(groupId);
        chosen.transition("AWAITING_PAYMENT", null, null, true);

        BookingEntity sibling = new BookingEntity("ZV-GRP-2", customerId, d2, null, "Cust", "c@test.com",
                "Stylist 2", "ZFD-2", "Styling", "Wedding", LocalDate.now().plusDays(5),
                LocalTime.of(11, 0), LocalTime.of(13, 0), 120,
                new BigDecimal("1000"), new BigDecimal("300"), new BigDecimal("700"),
                "Mall", null, "Inorbit", null, null, null, null);
        sibling.setBookingGroupId(groupId);

        when(bookings.findByBookingReferenceForUpdate("ZV-GRP-1")).thenReturn(Optional.of(chosen));
        when(bookings.findAllByBookingGroupIdForUpdate(groupId)).thenReturn(List.of(chosen, sibling));

        service.selectFromGroup(customer, "ZV-GRP-1");

        assertEquals("CANCELLED", sibling.getStatus());
        assertFalse(sibling.isSlotReserved());
        assertEquals("GROUP_ALTERNATIVE_CLOSED", sibling.getCancellationType());
        assertEquals("AWAITING_PAYMENT", chosen.getStatus());
        assertTrue(chosen.isSlotReserved());
    }

    private UserEntity user(UUID id, UserRole role) {
        UserEntity u = mock(UserEntity.class);
        when(u.getId()).thenReturn(id);
        when(u.getRoles()).thenReturn(Set.of(role));
        return u;
    }
}
