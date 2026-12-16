package com.zorevi.admin.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.nio.file.Path;

import com.zorevi.admin.dto.DesignerApplicationReviewDtos.ApplicationItem;
import com.zorevi.admin.dto.DesignerApplicationReviewDtos.ReviewResponse;
import com.zorevi.admin.entity.DesignerApplicationReviewEntity;
import com.zorevi.admin.repository.DesignerApplicationReviewRepository;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.designer.dto.DesignerApplicationResponse;
import com.zorevi.designer.dto.StoredApplicationFile;
import com.zorevi.designer.entity.DesignerApplicationEntity;
import com.zorevi.designer.repository.DesignerApplicationAccountLinkRepository;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.designer.service.DesignerApplicationFileStorage;
import com.zorevi.designer.service.DesignerProfileService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.user.service.UserAccountService;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

@Service
public class DesignerApplicationReviewService {
    private final DesignerApplicationRepository applications;
    private final DesignerApplicationAccountLinkRepository links;
    private final UserRepository users;
    private final DesignerApplicationReviewRepository reviews;
    private final JsonMapper jsonMapper;
    private final DesignerApplicationFileStorage fileStorage;
    private final DesignerProfileService designerProfiles;
    private final AdminActionAuditService audit;

    public DesignerApplicationReviewService(DesignerApplicationRepository applications,
            DesignerApplicationAccountLinkRepository links, UserRepository users,
            DesignerApplicationReviewRepository reviews, JsonMapper jsonMapper,
            DesignerApplicationFileStorage fileStorage, DesignerProfileService designerProfiles, AdminActionAuditService audit) {
        this.applications = applications;
        this.links = links;
        this.users = users;
        this.reviews = reviews;
        this.jsonMapper = jsonMapper;
        this.fileStorage = fileStorage;
        this.designerProfiles = designerProfiles;
        this.audit = audit;
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public List<ApplicationItem> list() {
        return applications.findAll(Sort.by(Sort.Direction.DESC, "submittedAt")).stream()
                .map(application -> new ApplicationItem(toResponse(application),
                        links.existsById(application.getApplicationId()), readAttachments(application)))
                .toList();
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public Path document(String applicationId, String storageName) {
        DesignerApplicationEntity application = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
        boolean belongsToApplication = readAttachments(application).stream()
                .anyMatch(file -> file.storageName().equals(storageName));
        if (!belongsToApplication) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
        return fileStorage.resolveStoredFile(applicationId, storageName);
    }

    @Transactional(transactionManager = "transactionManager")
    public ReviewResponse review(String applicationId, UUID adminUserId, String decision, String note) {
        DesignerApplicationEntity application = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
        String previous = application.getStatus();
        if (!List.of("PENDING_REVIEW", "CHANGES_REQUESTED", "IN_REVIEW").contains(previous.toUpperCase(Locale.ROOT))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This application has already received a final decision.");
        }

        String newStatus;
        boolean enablesDesignerLogin = false;
        switch (decision.trim().toUpperCase(Locale.ROOT)) {
            case "APPROVE" -> {
                if (applications.existsByEmailIgnoreCaseAndStatusIgnoreCaseAndApplicationIdNot(
                        application.getEmail(), "APPROVED", applicationId)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Another application for this email is already approved.");
                }
                var link = links.findByApplicationId(applicationId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                                "The applicant must create a verified account and link this application before approval."));
                UserEntity applicant = users.findById(link.getUserId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "The linked account no longer exists."));
                if (!applicant.isEmailVerified()
                        || !UserAccountService.normalizeEmail(applicant.getEmail()).equals(UserAccountService.normalizeEmail(application.getEmail()))) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "The linked account email is not verified for this application.");
                }
                if (applicant.getRoles().contains(UserRole.ADMIN)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Admin accounts cannot be converted to personal stylist accounts.");
                }
                Instant approvalTime = Instant.now();
                if (applicant.getDesignerCode() == null) {
                    applicant.assignDesignerCode(
                            PublicIdGenerator.generateUniqueCode("ZFD", users::existsByDesignerCode), approvalTime);
                }
                applicant.replaceWithRole(UserRole.PERSONAL_STYLIST, approvalTime);
                users.save(applicant);
                designerProfiles.createFromApprovedApplication(applicant, application);
                newStatus = "APPROVED";
                enablesDesignerLogin = true;
            }
            case "REJECT" -> newStatus = "REJECTED";
            case "REQUEST_CHANGES" -> newStatus = "CHANGES_REQUESTED";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported review decision.");
        }

        Instant reviewedAt = Instant.now();
        application.updateStatus(newStatus);
        applications.save(application);
        reviews.save(new DesignerApplicationReviewEntity(applicationId, adminUserId, previous, newStatus,
                note == null || note.isBlank() ? null : note.trim(), reviewedAt));
        UserEntity admin = users.findById(adminUserId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Admin account not found."));
        audit.record(admin, "DESIGNER_APPLICATION_" + newStatus, "DESIGNER_APPLICATION", applicationId,
                java.util.Map.of("previousStatus", previous, "status", newStatus, "note", note == null ? "" : note.trim()));
        return new ReviewResponse(applicationId, newStatus, enablesDesignerLogin, reviewedAt);
    }

    private DesignerApplicationResponse toResponse(DesignerApplicationEntity entity) {
        try {
            List<String> skills = jsonMapper.readValue(entity.getSkillsJson(), new tools.jackson.core.type.TypeReference<List<String>>() {});
            List<StoredApplicationFile> files = readAttachments(entity);
            return new DesignerApplicationResponse(entity.getApplicationId(), entity.getFullName(), entity.getPhone(),
                    entity.getEmail(), entity.getAddress(), entity.getCity(), skills, entity.getExperience(),
                    entity.getStartingPrice(), entity.getPortfolioLink(),
                    files.stream().filter(file -> file.category().equals("portfolio")).map(com.zorevi.designer.dto.StoredApplicationFile::storageName).toList(),
                    files.stream().filter(file -> file.category().equals("certificate")).map(com.zorevi.designer.dto.StoredApplicationFile::storageName).toList(),
                    files.stream().anyMatch(file -> file.category().equals("government-id")), entity.getStatus(), entity.getSubmittedAt());
        } catch (Exception exception) {
            throw new IllegalStateException("Could not read the saved personal stylist application.", exception);
        }
    }

    private List<StoredApplicationFile> readAttachments(DesignerApplicationEntity entity) {
        try {
            return jsonMapper.readValue(entity.getAttachmentsJson(),
                    new tools.jackson.core.type.TypeReference<List<StoredApplicationFile>>() {});
        } catch (Exception exception) {
            throw new IllegalStateException("Could not read the saved application documents.", exception);
        }
    }
}
