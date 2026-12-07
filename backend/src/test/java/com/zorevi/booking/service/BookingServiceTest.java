package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.booking.dto.BookingDtos.CreateBookingRequest;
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
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class BookingServiceTest {
    private BookingRepository bookings;
    private UserRepository users;
    private DesignerProfileRepository profiles;
    private DesignerServiceRepository services;
    private DesignerAvailabilityService availability;
    private BookingService service;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        users = mock(UserRepository.class);
        profiles = mock(DesignerProfileRepository.class);
        services = mock(DesignerServiceRepository.class);
        availability = mock(DesignerAvailabilityService.class);
        service = new BookingService(
                bookings,
                mock(BookingHistoryRepository.class),
                users,
                profiles,
                services,
                availability,
                mock(UserNotificationRepository.class));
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
        when(designer.getRoles()).thenReturn(Set.of(UserRole.DESIGNER));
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

        assertEquals("The designer has not configured a paid service price.", error.getReason());
        verify(bookings, never()).save(org.mockito.ArgumentMatchers.any(BookingEntity.class));
    }

    private DesignerProfileEntity profile(UUID designerId) {
        Instant now = Instant.now();
        return new DesignerProfileEntity(designerId, null, "Designer", "Fashion Designer", "",
                "Hyderabad", "Hyderabad", "1 year", "[]", "[]", BigDecimal.ZERO, null, now);
    }
}
