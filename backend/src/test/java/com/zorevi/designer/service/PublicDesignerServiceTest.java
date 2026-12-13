package com.zorevi.designer.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.dashboard.repository.BookingReviewRepository;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerResponse;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class PublicDesignerServiceTest {
    private DesignerProfileRepository profiles;
    private UserRepository users;
    private DesignerServiceRepository services;
    private BookingReviewRepository reviews;
    private PublicDesignerService service;

    @BeforeEach
    void setUp() {
        profiles = mock(DesignerProfileRepository.class);
        users = mock(UserRepository.class);
        services = mock(DesignerServiceRepository.class);
        reviews = mock(BookingReviewRepository.class);
        service = new PublicDesignerService(profiles, users, services, reviews, JsonMapper.builder().build());
    }

    @Test
    void listBatchesDesignerIdentitiesAndRoundsReviewRatings() {
        UUID aarohiId = UUID.randomUUID();
        UUID ananyaId = UUID.randomUUID();
        UUID nonDesignerId = UUID.randomUUID();
        Instant now = Instant.now();

        DesignerProfileEntity aarohi = new DesignerProfileEntity(
                aarohiId, "app-1", "Aarohi Mehta", "Women's & Bridal Styling",
                "+91 90000 00001", "Banjara Hills", "Hyderabad", "6+ Years",
                "[]", "[\"Bridal\"]", new BigDecimal("499.00"), null, now);
        DesignerProfileEntity ananya = new DesignerProfileEntity(
                ananyaId, "app-2", "Ananya Rao", "Traditional Wear Stylist",
                "+91 90000 00002", "Jubilee Hills", "Hyderabad", "4+ Years",
                "[]", "[\"Ethnic\"]", new BigDecimal("899.00"), null, now);
        ananya.updateProfileImagePath(ananyaId + "/" + UUID.randomUUID() + ".jpg", now);
        DesignerProfileEntity otherCity = new DesignerProfileEntity(
                UUID.randomUUID(), "app-3", "Mumbai Stylist", "Editorial",
                "+91 90000 00003", "Bandra", "Mumbai", "5 Years",
                "[]", "[]", new BigDecimal("999.00"), null, now);
        DesignerProfileEntity nonDesigner = new DesignerProfileEntity(
                nonDesignerId, "app-4", "Revoked Role", "Stylist",
                "+91 90000 00004", "Madhapur", "Hyderabad", "2 Years",
                "[]", "[]", new BigDecimal("499.00"), null, now);

        when(profiles.findAllByActiveTrueOrderByDisplayNameAsc())
                .thenReturn(List.of(aarohi, ananya, otherCity, nonDesigner));

        UserRepository.PublicDesignerIdentity aarohiIdentity = identity(aarohiId, "ZOR-DES-101");
        UserRepository.PublicDesignerIdentity ananyaIdentity = identity(ananyaId, null);
        when(users.findPublicDesignerIdentities(List.of(aarohiId, ananyaId, nonDesignerId), UserRole.DESIGNER))
                .thenReturn(List.of(aarohiIdentity, ananyaIdentity));

        BookingReviewRepository.PublicReviewStats aarohiStats = stats(aarohiId, 4.666666666666667d, 3L);
        when(reviews.findPublicStatsByDesignerIdIn(any(Collection.class)))
                .thenReturn(List.of(aarohiStats));

        List<PublicDesignerResponse> result = service.list("Hyderabad");

        assertEquals(2, result.size());
        assertEquals("Aarohi Mehta", result.get(0).name());
        assertEquals("ZOR-DES-101", result.get(0).designerCode());
        assertEquals(4.7d, result.get(0).averageRating());
        assertEquals(3L, result.get(0).reviewCount());

        assertEquals("Ananya Rao", result.get(1).name());
        assertNull(result.get(1).designerCode());
        assertNull(result.get(1).profileImagePath());
        assertEquals(0.0d, result.get(1).averageRating());
        assertEquals(0L, result.get(1).reviewCount());

        verify(users, never()).findById(any());
        verify(reviews, never()).findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(any(), any());
    }

    private static UserRepository.PublicDesignerIdentity identity(UUID id, String code) {
        return new UserRepository.PublicDesignerIdentity() {
            @Override public UUID getId() { return id; }
            @Override public String getDesignerCode() { return code; }
        };
    }

    private static BookingReviewRepository.PublicReviewStats stats(UUID designerId, double avg, long count) {
        return new BookingReviewRepository.PublicReviewStats() {
            @Override public UUID getDesignerId() { return designerId; }
            @Override public Double getAverageRating() { return avg; }
            @Override public Long getReviewCount() { return count; }
        };
    }
}
