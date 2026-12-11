package com.zorevi.partner.controller;

import java.nio.file.Path;
import java.util.List;

import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerOfferRequest;
import com.zorevi.partner.dto.PartnerDtos.PartnerOfferResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerReviewRequest;
import com.zorevi.partner.service.PartnerApplicationService;
import com.zorevi.partner.service.PartnerOfferService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/partners")
public class AdminPartnerController {
    private final PartnerApplicationService applications;
    private final PartnerOfferService offers;

    public AdminPartnerController(PartnerApplicationService applications, PartnerOfferService offers) {
        this.applications = applications;
        this.offers = offers;
    }

    @GetMapping("/applications")
    public List<PartnerApplicationResponse> listApplications() {
        return applications.listAll();
    }

    @PostMapping("/applications/{applicationId}/review")
    public PartnerApplicationResponse reviewApplication(
            @PathVariable String applicationId,
            @Valid @RequestBody PartnerReviewRequest request,
            Authentication authentication) {
        UserEntity admin = (UserEntity) authentication.getPrincipal();
        return applications.review(applicationId, admin, request.decision(), request.note());
    }

    @GetMapping("/applications/{applicationId}/documents/{storageName}")
    public ResponseEntity<Resource> document(@PathVariable String applicationId, @PathVariable String storageName) {
        Path path = applications.document(applicationId, storageName);
        Resource resource = new FileSystemResource(path);
        return ResponseEntity.ok()
                .contentType(MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(path.getFileName().toString()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(resource);
    }

    @GetMapping("/offers")
    public List<PartnerOfferResponse> listOffers() {
        return offers.listAllAdmin();
    }

    @PostMapping("/offers")
    public PartnerOfferResponse createOffer(@Valid @RequestBody PartnerOfferRequest request) {
        return offers.saveOffer(null, request);
    }

    @PutMapping("/offers/{id}")
    public PartnerOfferResponse updateOffer(@PathVariable String id, @Valid @RequestBody PartnerOfferRequest request) {
        return offers.saveOffer(id, request);
    }

    @DeleteMapping("/offers/{id}")
    public void deleteOffer(@PathVariable String id) {
        offers.deleteOffer(id);
    }
}
