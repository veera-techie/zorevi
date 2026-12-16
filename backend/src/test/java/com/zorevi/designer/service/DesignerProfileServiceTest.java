package com.zorevi.designer.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.booking.service.DesignerAvailabilityService;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class DesignerProfileServiceTest {
    private DesignerProfileRepository profiles;
    private DesignerAvailabilityService availability;
    private DesignerProfileService service;

    @BeforeEach
    void setUp() {
        profiles = mock(DesignerProfileRepository.class);
        availability = mock(DesignerAvailabilityService.class);
        service = new DesignerProfileService(profiles, mock(JsonMapper.class), availability);
    }

    @Test
    void assignsDefaultPriceToExistingDevelopmentProfilesWithoutAStartingPrice() {
        UUID userId = UUID.randomUUID();
        UserEntity user = designerUser(userId);
        DesignerProfileEntity profile = profile(userId, BigDecimal.ZERO);
        when(profiles.findById(userId)).thenReturn(Optional.of(profile));

        service.ensureDevelopmentProfile(user);

        assertEquals(new BigDecimal("999.00"), profile.getStartingPrice());
        verify(profiles).save(profile);
        verify(availability).ensureDefaultWeeklySchedule(userId);
    }

    @Test
    void preservesAnExistingDevelopmentStartingPrice() {
        UUID userId = UUID.randomUUID();
        UserEntity user = designerUser(userId);
        DesignerProfileEntity profile = profile(userId, new BigDecimal("1299.00"));
        when(profiles.findById(userId)).thenReturn(Optional.of(profile));

        service.ensureDevelopmentProfile(user);

        assertEquals(new BigDecimal("1299.00"), profile.getStartingPrice());
        verify(profiles, never()).save(profile);
        verify(availability).ensureDefaultWeeklySchedule(userId);
    }

    private UserEntity designerUser(UUID userId) {
        UserEntity user = mock(UserEntity.class);
        when(user.getId()).thenReturn(userId);
        when(user.getRoles()).thenReturn(Set.of(UserRole.PERSONAL_STYLIST));
        return user;
    }

    private DesignerProfileEntity profile(UUID userId, BigDecimal startingPrice) {
        Instant now = Instant.now();
        return new DesignerProfileEntity(userId, null, "Aarohi Mehta", "Personal Stylist", "",
                "Hyderabad", "Hyderabad", "1 year", "[]", "[]", startingPrice, null, now);
    }
}
