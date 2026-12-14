package com.zorevi.partner;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.catalog.repository.FashionHubRepository;
import com.zorevi.designer.service.DesignerApplicationFileStorage;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationRequest;
import com.zorevi.partner.dto.PartnerDtos.PartnerOfferRequest;
import com.zorevi.partner.entity.PartnerApplicationEntity;
import com.zorevi.partner.entity.PartnerOfferEntity;
import com.zorevi.partner.repository.NewsletterSubscriberRepository;
import com.zorevi.partner.repository.PartnerApplicationRepository;
import com.zorevi.partner.repository.PartnerOfferRepository;
import com.zorevi.partner.service.PartnerApplicationService;
import com.zorevi.partner.service.PartnerOfferService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

class PartnerServiceTest {
    @Test
    void filtersOutFutureStartOffersFromActiveList() {
        PartnerOfferRepository offers = mock(PartnerOfferRepository.class);
        FashionHubRepository hubs = mock(FashionHubRepository.class);
        NewsletterSubscriberRepository subscribers = mock(NewsletterSubscriberRepository.class);
        PartnerOfferService service = new PartnerOfferService(offers, hubs, subscribers, JsonMapper.builder().build());

        PartnerOfferEntity current = new PartnerOfferEntity(
                "offer-1", "ZARA", "FASHION_BRAND", null, "Hyderabad", "ZARA", null,
                true, "11:00 AM - 4:00 PM", "Flat 10% OFF", "Details", "ZARA10", "10% OFF",
                false, "[\"Zara\"]", LocalDate.now().minusDays(1), LocalDate.now().plusDays(10), true, Instant.now());
        PartnerOfferEntity future = new PartnerOfferEntity(
                "offer-2", "H&M", "FASHION_BRAND", null, "Hyderabad", "H&M", null,
                true, "12:00 PM - 6:00 PM", "Future Promo", "Details", "HM20", "20% OFF",
                true, "[\"H&M\"]", LocalDate.now().plusDays(2), LocalDate.now().plusDays(20), true, Instant.now());

        when(offers.findAllByActiveTrueAndValidUntilGreaterThanEqualOrderByCreatedAtDesc(any(LocalDate.class)))
                .thenReturn(List.of(current, future));

        var result = service.listActive("Hyderabad", null);
        assertEquals(1, result.size());
        assertEquals("offer-1", result.get(0).id());
    }

    @Test
    void rejectsOfferWhenValidUntilPrecedesValidFrom() {
        PartnerOfferService service = new PartnerOfferService(
                mock(PartnerOfferRepository.class),
                mock(FashionHubRepository.class),
                mock(NewsletterSubscriberRepository.class),
                JsonMapper.builder().build());

        PartnerOfferRequest invalid = new PartnerOfferRequest(
                "ZARA", "FASHION_BRAND", null, "Hyderabad", "ZARA", null, true, "11:00 AM - 4:00 PM",
                "Promo", "Desc", "CODE", "10% OFF", false, List.of("Zara"),
                LocalDate.now().plusDays(5), LocalDate.now(), true);

        assertThrows(ResponseStatusException.class, () -> service.saveOffer(null, invalid));
    }

    @Test
    void submitsPartnerApplicationWithReferenceIdAndPendingStatus() {
        PartnerApplicationRepository repo = mock(PartnerApplicationRepository.class);
        when(repo.existsByBusinessEmailIgnoreCaseAndStatusIn(any(), any())).thenReturn(false);
        when(repo.saveAndFlush(any(PartnerApplicationEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        PartnerApplicationService service = new PartnerApplicationService(
                repo,
                mock(DesignerApplicationFileStorage.class),
                mock(AdminActionAuditService.class),
                JsonMapper.builder().build());

        var response = service.submit(new PartnerApplicationRequest(
                "SHOPPING_MALL", "Inorbit Mall", "Meera Rao", "partners@inorbit.example",
                "+91 9876543210", "Hyderabad", "Madhapur, Hyderabad", "https://inorbit.example",
                "@inorbit", "Host stylist lounge", "10% OFF with stylist", "11 AM - 6 PM"), List.of());

        assertTrue(response.applicationId().matches("^PRT-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        assertEquals("PENDING_REVIEW", response.status());
        assertEquals("SHOPPING_MALL", response.businessType());
    }

    @Test
    void tracksSubmittedPartnerApplicationStatus() {
        PartnerApplicationRepository repo = mock(PartnerApplicationRepository.class);
        PartnerApplicationEntity entity = new PartnerApplicationEntity(
                "PRT-2026-1234ABCD", "FASHION_BRAND", "ZARA", "Aman", "aman@zara.example",
                "+91 9999999999", "Hyderabad", "Banjara Hills", null, null,
                "In-store stylist desk", null, null, "[]", "IN_REVIEW", Instant.now());
        when(repo.findById("PRT-2026-1234ABCD")).thenReturn(Optional.of(entity));

        PartnerApplicationService service = new PartnerApplicationService(
                repo, mock(DesignerApplicationFileStorage.class), mock(AdminActionAuditService.class), JsonMapper.builder().build());

        var status = service.trackStatus("PRT-2026-1234ABCD");
        assertEquals("IN_REVIEW", status.status());
        assertEquals("ZARA", status.businessName());
    }
}
