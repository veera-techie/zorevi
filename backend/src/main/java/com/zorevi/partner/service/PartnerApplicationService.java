package com.zorevi.partner.service;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Instant;
import java.time.Year;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.designer.dto.StoredApplicationFile;
import com.zorevi.designer.service.DesignerApplicationFileStorage;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationRequest;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationResponse;
import com.zorevi.partner.dto.PartnerDtos.PartnerApplicationStatusResponse;
import com.zorevi.partner.entity.PartnerApplicationEntity;
import com.zorevi.partner.repository.PartnerApplicationRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.service.UserAccountService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class PartnerApplicationService {
    private static final Set<String> VALID_TYPES = Set.of("SHOPPING_MALL", "FASHION_BRAND", "RETAIL_STORE");
    private static final TypeReference<List<StoredApplicationFile>> FILES_TYPE = new TypeReference<>() {};

    private final PartnerApplicationRepository applications;
    private final DesignerApplicationFileStorage fileStorage;
    private final AdminActionAuditService audit;
    private final JsonMapper mapper;

    public PartnerApplicationService(
            PartnerApplicationRepository applications,
            DesignerApplicationFileStorage fileStorage,
            AdminActionAuditService audit,
            JsonMapper mapper) {
        this.applications = applications;
        this.fileStorage = fileStorage;
        this.audit = audit;
        this.mapper = mapper;
    }

    @Transactional(transactionManager = "transactionManager")
    public PartnerApplicationResponse submit(PartnerApplicationRequest request, List<MultipartFile> supportingDocuments) {
        String type = normalizeBusinessType(request.businessType());
        String email = UserAccountService.normalizeEmail(request.businessEmail());
        if (applications.existsByBusinessEmailIgnoreCaseAndStatusIn(
                email, List.of("PENDING_REVIEW", "IN_REVIEW", "CHANGES_REQUESTED", "APPROVED"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A partnership request for this business email is already active. Track it using your reference ID.");
        }

        String applicationId = PublicIdGenerator.generateUniqueCode("PRT", applications::existsById);
        try {
            List<StoredApplicationFile> files = (supportingDocuments != null && !supportingDocuments.isEmpty())
                    ? fileStorage.save(applicationId, null, supportingDocuments, null)
                    : List.of();
            PartnerApplicationEntity entity = new PartnerApplicationEntity(
                    applicationId,
                    type,
                    request.businessName().trim(),
                    request.contactPerson().trim(),
                    email,
                    request.mobileNumber().trim(),
                    request.city().trim(),
                    request.businessAddress().trim(),
                    clean(request.websiteUrl()),
                    clean(request.socialHandle()),
                    request.requirements().trim(),
                    clean(request.proposedOfferSummary()),
                    clean(request.stylistTimings()),
                    writeJson(files),
                    "PENDING_REVIEW",
                    Instant.now());
            return toResponse(applications.saveAndFlush(entity));
        } catch (IOException | RuntimeException exception) {
            fileStorage.deleteApplicationFiles(applicationId);
            throw exception instanceof ResponseStatusException statusException
                    ? statusException
                    : new IllegalStateException("Could not save partnership application.", exception);
        }
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public PartnerApplicationStatusResponse trackStatus(String applicationId) {
        PartnerApplicationEntity entity = applications.findById(applicationId.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No partnership application found with that reference ID."));
        return new PartnerApplicationStatusResponse(
                entity.getApplicationId(),
                entity.getBusinessType(),
                entity.getBusinessName(),
                entity.getCity(),
                entity.getStatus(),
                entity.getReviewNote(),
                entity.getReviewedAt(),
                entity.getSubmittedAt(),
                entity.getUpdatedAt());
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public List<PartnerApplicationResponse> listAll() {
        return applications.findAllByOrderBySubmittedAtDesc().stream().map(this::toResponse).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public PartnerApplicationResponse review(String applicationId, UserEntity admin, String decision, String note) {
        PartnerApplicationEntity entity = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Partnership application not found."));
        String nextStatus = switch (decision.trim().toUpperCase(Locale.ROOT)) {
            case "APPROVE" -> "APPROVED";
            case "REJECT" -> "REJECTED";
            case "IN_REVIEW" -> "IN_REVIEW";
            case "REQUEST_CHANGES" -> "CHANGES_REQUESTED";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported review decision.");
        };
        String previous = entity.getStatus();
        entity.review(nextStatus, clean(note), admin.getId(), Instant.now());
        PartnerApplicationEntity saved = applications.save(entity);
        audit.record(admin, "PARTNER_APPLICATION_" + nextStatus, "PARTNER_APPLICATION", applicationId,
                Map.of("previousStatus", previous, "status", nextStatus, "note", note == null ? "" : note.trim()));
        return toResponse(saved);
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public Path document(String applicationId, String storageName) {
        PartnerApplicationEntity entity = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Partnership application not found."));
        boolean ownsFile = readFiles(entity.getAttachmentsJson()).stream()
                .anyMatch(file -> file.storageName().equals(storageName));
        if (!ownsFile) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
        }
        return fileStorage.resolveStoredFile(applicationId, storageName);
    }

    private String normalizeBusinessType(String raw) {
        String normalized = raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
        if (!VALID_TYPES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Business type must be SHOPPING_MALL, FASHION_BRAND, or RETAIL_STORE.");
        }
        return normalized;
    }

    private PartnerApplicationResponse toResponse(PartnerApplicationEntity e) {
        return new PartnerApplicationResponse(
                e.getApplicationId(),
                e.getBusinessType(),
                e.getBusinessName(),
                e.getContactPerson(),
                e.getBusinessEmail(),
                e.getMobileNumber(),
                e.getCity(),
                e.getBusinessAddress(),
                e.getWebsiteUrl(),
                e.getSocialHandle(),
                e.getRequirements(),
                e.getProposedOfferSummary(),
                e.getStylistTimings(),
                readFiles(e.getAttachmentsJson()).stream().map(StoredApplicationFile::storageName).toList(),
                e.getStatus(),
                e.getReviewNote(),
                e.getReviewedAt(),
                e.getSubmittedAt(),
                e.getUpdatedAt());
    }

    private List<StoredApplicationFile> readFiles(String json) {
        try {
            return mapper.readValue(json, FILES_TYPE);
        } catch (JacksonException exception) {
            return List.of();
        }
    }

    private String writeJson(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not encode partner application details.", exception);
        }
    }

    private String clean(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
