package com.zorevi.partner.controller;

import java.util.List;

import com.zorevi.partner.dto.PartnerDtos.NewsletterRequest;
import com.zorevi.partner.dto.PartnerDtos.NewsletterResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationRequest;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationStatusResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerOfferResponse;
import com.zorevi.partner.service.PartnerApplicationService;
import com.zorevi.partner.service.PartnerOfferService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class PublicPartnerController {
    private final PartnerApplicationService applications;
    private final PartnerOfferService offers;

    public PublicPartnerController(PartnerApplicationService applications, PartnerOfferService offers) {
        this.applications = applications;
        this.offers = offers;
    }

    @PostMapping(value = "/api/partner-applications", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PartnerApplicationResponse> submitMultipart(
            @Valid @RequestPart("application") PartnerApplicationRequest request,
            @RequestPart(value = "supportingDocuments", required = false) List<MultipartFile> supportingDocuments) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applications.submit(request, supportingDocuments));
    }

    @PostMapping(value = "/api/partner-applications", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PartnerApplicationResponse> submitJson(
            @Valid @RequestBody PartnerApplicationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applications.submit(request, List.of()));
    }

    @GetMapping("/api/partner-applications/{applicationId}")
    public PartnerApplicationStatusResponse trackStatus(@PathVariable String applicationId) {
        return applications.trackStatus(applicationId);
    }

    @GetMapping("/api/catalog/offers")
    public List<PartnerOfferResponse> activeOffers(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String hubId) {
        return offers.listActive(city, hubId);
    }

    @GetMapping("/api/catalog/offers/{id}")
    public PartnerOfferResponse activeOffer(@PathVariable String id) {
        return offers.getActive(id);
    }

    @PostMapping("/api/public/newsletter")
    public ResponseEntity<NewsletterResponse> subscribeNewsletter(@Valid @RequestBody NewsletterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(offers.subscribeNewsletter(request));
    }
}
