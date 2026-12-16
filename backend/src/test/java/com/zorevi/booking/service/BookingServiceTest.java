package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.booking.dto.BookingDtos.BookingResponse;
import com.zorevi.booking.dto.BookingDtos.CancelRequest;
import com.zorevi.booking.dto.BookingDtos.CreateBookingRequest;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.dashboard.entity.UserNotificationEntity;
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
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class BookingServiceTest {
    private BookingRepository bookings;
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
        users = mock(UserRepository.class);
        profiles = mock(DesignerProfileRepository.class);
        services = mock(DesignerServiceRepository.class);
        availability = mock(DesignerAvailabilityService.class);
        notifications = mock(UserNotificationRepository.class);
        refunds = mock(BookingRefundRepository.class);
        service = new BookingService(
                bookings,
                mock(BookingHistoryRepository.class),
                users,
                profiles,
                services,
                availability,
                notifications,
                refunds);
    }

    @Test
    void rejectsBookingWhenNeitherServiceNorDesignerHasAPaidPrice() {
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity customer = mock(UserEntity.class);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));
        when(customer.isEmailVerified()).thenReturn(true);

        UserEntity designer = mock(UserEntity.class);
        when(designer.getId()).thenReturn(designerId);
        when(designer.getRoles()).thenReturn(Set.of(UserRole.PERSONAL_STYLIST));
        when(users.findById(designerId)).thenReturn(Optional.of(designer));
        when(profiles.findByUserIdForUpdate(designerId)).thenReturn(Optional.of(profile(designerId)));
        when(services.findByDesignerIdAndNameIgnoreCaseAndActiveTrue(designerId, "Styling consultation"))
                .thenReturn(Optional.empty());

        CreateBookingRequest request = new CreateBookingRequest(
                designerId.toString(), null, null, "Styling consultation",
                LocalDate.now().plusDays(5), "10:00", "Wedding", "Online Video Consultation",
                null, null, null, null, null, null);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> service.create(customer, request));

        assertEquals("The personal stylist has not configured a paid service price.", error.getReason());
        verify(bookings, never()).save(org.mockito.ArgumentMatchers.any(BookingEntity.class));
    }

    @Test
    void completingPaidAdvanceSessionNotifiesCustomerToPayBalance() {
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        String reference = "ZV-" + UUID.randomUUID();
        UserEntity designer = mock(UserEntity.class);
        when(designer.getId()).thenReturn(designerId);
        when(designer.getRoles()).thenReturn(Set.of(UserRole.PERSONAL_STYLIST));

        BookingEntity booking = booking(reference, customerId, designerId);
        booking.transition("CONFIRMED", null, null, true);
        booking.recordVerifiedPayment("ADVANCE", new BigDecimal("30.00"), true, false);
        when(bookings.findByBookingReferenceForUpdate(reference)).thenReturn(Optional.of(booking));
        when(bookings.save(org.mockito.ArgumentMatchers.any(BookingEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        service.complete(designer, reference);

        ArgumentCaptor<UserNotificationEntity> captor = ArgumentCaptor.forClass(UserNotificationEntity.class);
        verify(notifications, times(2)).save(captor.capture());
        UserNotificationEntity balanceNotification = captor.getAllValues().stream()
                .filter(notification -> "PAYMENT".equals(notification.getType()))
                .findFirst()
                .orElseThrow();
        assertEquals(customerId, balanceNotification.getUserId());
        assertTrue(balanceNotification.getMessage().contains("₹70.00"));
        assertTrue(balanceNotification.getLink().contains("stage=BALANCE"));
    }

    @Test
    void cancellingPaidBookingCreatesRefundRequestAndMarksRefundDue() {
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        String reference = "ZV-" + UUID.randomUUID();
        UserEntity customer = mock(UserEntity.class);
        when(customer.getId()).thenReturn(customerId);
        when(customer.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));

        BookingEntity booking = booking(reference, customerId, designerId);
        booking.transition("CONFIRMED", null, null, true);
        booking.recordVerifiedPayment("ADVANCE", new BigDecimal("30.00"), true, false);
        when(bookings.findByBookingReferenceForUpdate(reference)).thenReturn(Optional.of(booking));
        when(bookings.save(org.mockito.ArgumentMatchers.any(BookingEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        service.cancel(customer, reference, new CancelRequest("Schedule conflict"));

        ArgumentCaptor<BookingRefundEntity> refundCaptor = ArgumentCaptor.forClass(BookingRefundEntity.class);
        verify(refunds).save(refundCaptor.capture());
        assertEquals(new BigDecimal("30.00"), refundCaptor.getValue().getAmount());
        assertEquals("REFUND_DUE", booking.getPaymentStatus());
    }

    @Test
    void createsBookingWithTenCharacterAlphanumericReferenceAndRetriesOnCollision() {
        UUID customerId = UUID.randomUUID();
        UUID designerId = UUID.randomUUID();
        UserEntity customer = new UserEntity("Customer", "customer@example.com", "cust1", "hash", Instant.now(), UserRole.CUSTOMER);
        org.springframework.test.util.ReflectionTestUtils.setField(customer, "id", customerId);
        customer.verifyEmail(Instant.now());

        UserEntity designer = new UserEntity("Aarohi", "aarohi@zorevi.in", "aaroh", "hash", Instant.now(), UserRole.DESIGNER);
        org.springframework.test.util.ReflectionTestUtils.setField(designer, "id", designerId);

        DesignerProfileEntity pricedProfile = new DesignerProfileEntity(
                designerId, "DSN-ABCDE12345", "Aarohi", "Personal Stylist", "+91 90000 00000",
                "Road 1", "Hyderabad", "5 years", "[]", "[]", new BigDecimal("500.00"), null, Instant.now());

        when(users.findById(designerId)).thenReturn(Optional.of(designer));
        when(profiles.findByUserIdForUpdate(designerId)).thenReturn(Optional.of(pricedProfile));
        when(services.findByDesignerIdAndNameIgnoreCaseAndActiveTrue(designerId, "Styling consultation"))
                .thenReturn(Optional.empty());
        when(bookings.existsByBookingReference(org.mockito.ArgumentMatchers.anyString())).thenReturn(true, false);
        when(bookings.save(org.mockito.ArgumentMatchers.any(BookingEntity.class)))
                .thenAnswer(invocation -> {
                    BookingEntity entity = invocation.getArgument(0);
                    org.springframework.test.util.ReflectionTestUtils.setField(entity, "id", UUID.randomUUID());
                    return entity;
                });

        CreateBookingRequest request = new CreateBookingRequest(
                designerId.toString(), null, null, "Styling consultation",
                LocalDate.now().plusDays(5), "10:00", "Wedding", "Online Consultation",
                null, null, null, null, null, null);

        BookingResponse response = service.create(customer, request);

        assertTrue(response.id().matches("^ZV-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        assertTrue(response.recordId() != null);
        verify(bookings, times(2)).existsByBookingReference(org.mockito.ArgumentMatchers.anyString());
    }

    private BookingEntity booking(String reference, UUID customerId, UUID designerId) {
        return new BookingEntity(reference, customerId, designerId, null, "Customer", "customer@example.com",
                "Designer", null, "Styling consultation", "Wedding", LocalDate.now().plusDays(1),
                java.time.LocalTime.of(10, 0), java.time.LocalTime.of(11, 0), 60,
                new BigDecimal("100.00"), new BigDecimal("30.00"), new BigDecimal("70.00"),
                "Online", null, null, null, null, null, null);
    }

    private DesignerProfileEntity profile(UUID designerId) {
        Instant now = Instant.now();
        return new DesignerProfileEntity(designerId, null, "Designer", "Fashion Designer", "",
                "Hyderabad", "Hyderabad", "1 year", "[]", "[]", BigDecimal.ZERO, null, now);
    }
}
