package com.zorevi.partner.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import com.zorevi.catalog.entity.FashionHubEntity;
import com.zorevi.catalog.repository.FashionHubRepository;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.partner.dto.PartnerDtos.NewsletterRequest;
import com.zorevi.partner.dto.PartnerDtos.NewsletterResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerOfferRequest;
import com.zorevi.partner.dto.PartnerDtos.PartnerOfferResponse;
import com.zorevi.partner.entity.NewsletterSubscriberEntity;
import com.zorevi.partner.entity.PartnerOfferEntity;
import com.zorevi.partner.repository.NewsletterSubscriberRepository;
import com.zorevi.partner.repository.PartnerOfferRepository;
import com.zorevi.user.service.UserAccountService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class PartnerOfferService {
    private static final Set<String> VALID_TYPES = Set.of("SHOPPING_MALL", "FASHION_BRAND", "RETAIL_STORE");
    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() {};

    private final PartnerOfferRepository offers;
    private final FashionHubRepository hubs;
    private final NewsletterSubscriberRepository subscribers;
    private final JsonMapper mapper;

    public PartnerOfferService(
            PartnerOfferRepository offers,
            FashionHubRepository hubs,
            NewsletterSubscriberRepository subscribers,
            JsonMapper mapper) {
        this.offers = offers;
        this.hubs = hubs;
        this.subscribers = subscribers;
        this.mapper = mapper;
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public List<PartnerOfferResponse> listActive(String city, String hubId) {
        LocalDate today = LocalDate.now();
        return offers.findAllByActiveTrueAndValidUntilGreaterThanEqualOrderByCreatedAtDesc(today).stream()
                .filter(offer -> !offer.getValidFrom().isAfter(today))
                .filter(offer -> !StringUtils.hasText(city) || offer.getCity().equalsIgnoreCase(city.trim()))
                .filter(offer -> !StringUtils.hasText(hubId) || hubId.trim().equals(offer.getHubId()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public PartnerOfferResponse getActive(String id) {
        LocalDate today = LocalDate.now();
        return offers.findById(id)
                .filter(PartnerOfferEntity::isActive)
                .filter(offer -> !offer.getValidUntil().isBefore(today) && !offer.getValidFrom().isAfter(today))
                .map(this::toResponse)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Partner offer not found or expired."));
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public List<PartnerOfferResponse> listAllAdmin() {
        return offers.findAllByOrderByCreatedAtDesc().stream().map(this::toResponse).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public PartnerOfferResponse saveOffer(String id, PartnerOfferRequest request) {
        String type = request.partnerType().trim().toUpperCase(Locale.ROOT).replace(' ', '_');
        if (!VALID_TYPES.contains(type)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid partner type.");
        }
        if (request.validUntil().isBefore(request.validFrom())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Offer end date must be on or after start date.");
        }
        String hubId = StringUtils.hasText(request.hubId()) ? request.hubId().trim() : null;
        if (hubId != null && !hubs.existsById(hubId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected fashion hub does not exist.");
        }

        String brandsJson = writeJson(request.applicableBrands() == null ? List.of()
                : request.applicableBrands().stream().map(String::trim).filter(StringUtils::hasText).toList());
        String key = StringUtils.hasText(id) ? id.trim() : PublicIdGenerator.generateUniqueCode("offer", offers::existsById);
        Instant now = Instant.now();

        PartnerOfferEntity entity = offers.findById(key).orElse(null);
        if (entity == null) {
            entity = new PartnerOfferEntity(
                    key,
                    request.partnerName().trim(),
                    type,
                    hubId,
                    request.city().trim(),
                    request.brandLogoText().trim(),
                    clean(request.imagePath()),
                    request.stylistAvailable(),
                    clean(request.stylistTimings()),
                    request.offerHeadline().trim(),
                    clean(request.offerDescription()),
                    clean(request.couponCode()),
                    clean(request.discountLabel()),
                    request.freeStylistSession(),
                    brandsJson,
                    request.validFrom(),
                    request.validUntil(),
                    request.active(),
                    now);
        } else {
            entity.update(
                    request.partnerName().trim(),
                    type,
                    hubId,
                    request.city().trim(),
                    request.brandLogoText().trim(),
                    clean(request.imagePath()),
                    request.stylistAvailable(),
                    clean(request.stylistTimings()),
                    request.offerHeadline().trim(),
                    clean(request.offerDescription()),
                    clean(request.couponCode()),
                    clean(request.discountLabel()),
                    request.freeStylistSession(),
                    brandsJson,
                    request.validFrom(),
                    request.validUntil(),
                    request.active(),
                    now);
        }
        return toResponse(offers.save(entity));
    }

    @Transactional(transactionManager = "transactionManager")
    public void deleteOffer(String id) {
        if (!offers.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Partner offer not found.");
        }
        offers.deleteById(id);
    }

    @Transactional(transactionManager = "transactionManager")
    public NewsletterResponse subscribeNewsletter(NewsletterRequest request) {
        String email = UserAccountService.normalizeEmail(request.email());
        var existing = subscribers.findByEmailIgnoreCase(email);
        if (existing.isPresent()) {
            return new NewsletterResponse(existing.get().getEmail(), true, existing.get().getSubscribedAt());
        }
        NewsletterSubscriberEntity saved = subscribers.save(new NewsletterSubscriberEntity(email, Instant.now()));
        return new NewsletterResponse(saved.getEmail(), false, saved.getSubscribedAt());
    }

    private PartnerOfferResponse toResponse(PartnerOfferEntity e) {
        String hubName = e.getHubId() == null ? null
                : hubs.findById(e.getHubId()).map(FashionHubEntity::getName).orElse(null);
        return new PartnerOfferResponse(
                e.getId(),
                e.getPartnerName(),
                e.getPartnerType(),
                e.getHubId(),
                hubName,
                e.getCity(),
                e.getBrandLogoText(),
                e.getImagePath(),
                e.isStylistAvailable(),
                e.getStylistTimings(),
                e.getOfferHeadline(),
                e.getOfferDescription(),
                e.getCouponCode(),
                e.getDiscountLabel(),
                e.isFreeStylistSession(),
                readStrings(e.getApplicableBrandsJson()),
                e.getValidFrom(),
                e.getValidUntil(),
                e.isActive(),
                e.getCreatedAt(),
                e.getUpdatedAt());
    }

    private List<String> readStrings(String json) {
        try {
            return mapper.readValue(json, STRING_LIST);
        } catch (JacksonException exception) {
            return List.of();
        }
    }

    private String writeJson(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not save offer details.", exception);
        }
    }

    private String clean(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
