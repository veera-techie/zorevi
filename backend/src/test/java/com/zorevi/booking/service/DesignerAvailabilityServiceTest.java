package com.zorevi.booking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.booking.entity.DesignerWeeklyAvailabilityEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.booking.repository.DesignerAvailabilityExceptionRepository;
import com.zorevi.booking.repository.DesignerAvailabilitySettingsRepository;
import com.zorevi.booking.repository.DesignerWeeklyAvailabilityRepository;
import com.zorevi.designer.repository.DesignerProfileRepository;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class DesignerAvailabilityServiceTest {
    private DesignerWeeklyAvailabilityRepository weekly;
    private DesignerAvailabilityService service;

    @BeforeEach
    void setUp() {
        weekly = mock(DesignerWeeklyAvailabilityRepository.class);
        service = new DesignerAvailabilityService(
                mock(DesignerProfileRepository.class),
                weekly,
                mock(DesignerAvailabilitySettingsRepository.class),
                mock(DesignerAvailabilityExceptionRepository.class),
                mock(BookingRepository.class));
    }

    @Test
    void initializesEveryWeekdayWhenNoScheduleExists() {
        UUID designerId = UUID.randomUUID();
        when(weekly.findAllByDesignerIdOrderByDayOfWeekAsc(designerId)).thenReturn(List.of());

        service.ensureDefaultWeeklySchedule(designerId);

        verify(weekly).saveAll(argThat((Iterable<DesignerWeeklyAvailabilityEntity> saved) -> {
            List<DesignerWeeklyAvailabilityEntity> days = new ArrayList<>();
            saved.forEach(days::add);
            assertEquals(7, days.size());
            for (int i = 0; i < days.size(); i++) {
                DesignerWeeklyAvailabilityEntity day = days.get(i);
                assertEquals(i + 1, day.getDayOfWeek());
                assertTrue(day.isEnabled());
                assertEquals(LocalTime.of(10, 0), day.getStartTime());
                assertEquals(LocalTime.of(19, 0), day.getEndTime());
            }
            return true;
        }));
    }

    @Test
    void preservesAnExistingWeeklySchedule() {
        UUID designerId = UUID.randomUUID();
        when(weekly.findAllByDesignerIdOrderByDayOfWeekAsc(designerId))
                .thenReturn(List.of(mock(DesignerWeeklyAvailabilityEntity.class)));

        service.ensureDefaultWeeklySchedule(designerId);

        verify(weekly, never()).saveAll(org.mockito.ArgumentMatchers.<Iterable<DesignerWeeklyAvailabilityEntity>>any());
    }
}
