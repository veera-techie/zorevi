package com.zorevi.designer.service;

import java.time.Instant;
import java.util.UUID;

import com.zorevi.designer.entity.DesignerApplicationAccountLinkEntity;
import com.zorevi.designer.repository.DesignerApplicationAccountLinkRepository;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.service.UserAccountService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DesignerApplicationAccountLinkService {
    private final DesignerApplicationRepository applications;
    private final DesignerApplicationAccountLinkRepository links;
    private final UserAccountService accounts;

    public DesignerApplicationAccountLinkService(DesignerApplicationRepository applications,
                                                   DesignerApplicationAccountLinkRepository links,
                                                   UserAccountService accounts) {
        this.applications = applications;
        this.links = links;
        this.accounts = accounts;
    }

    @Transactional(transactionManager = "transactionManager")
    public ApplicantRegistrationResponse register(String applicationId, String password, boolean termsAccepted) {
        var application = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
        if ("APPROVED".equalsIgnoreCase(application.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This application is already approved. Sign in to your personal stylist account.");
        }
        UserEntity user = accounts.registerDesignerApplicant(application.getFullName(), application.getEmail(), password, termsAccepted);
        return new ApplicantRegistrationResponse("Check your email for a verification code.", user.getEmail(), user.getAccountUsername());
    }

    @Transactional(transactionManager = "transactionManager")
    public LinkResponse link(String applicationId, UserEntity user) {
        if (!user.isEmailVerified()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your account email first.");
        var application = applications.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
        if (!UserAccountService.normalizeEmail(application.getEmail()).equals(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This application does not belong to the verified account email.");
        }
        var current = links.findByApplicationId(applicationId);
        if (current.isPresent()) {
            if (!current.get().getUserId().equals(user.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This application is already linked to another account.");
            }
            return new LinkResponse(applicationId, user.getId(), current.get().getLinkedAt());
        }
        var saved = links.save(new DesignerApplicationAccountLinkEntity(applicationId, user.getId(), Instant.now()));
        return new LinkResponse(saved.getApplicationId(), saved.getUserId(), saved.getLinkedAt());
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public ApplicationStatusResponse myApplication(UserEntity user) {
        var link = links.findTopByUserIdOrderByLinkedAtDesc(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No personal stylist application is linked to this account yet."));
        var application = applications.findById(link.getApplicationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The linked application could not be found."));
        return new ApplicationStatusResponse(application.getApplicationId(), application.getStatus());
    }

    public record LinkResponse(String applicationId, UUID userId, Instant linkedAt) {}
    public record ApplicationStatusResponse(String applicationId, String status) {}
    public record ApplicantRegistrationResponse(String message, String email, String username) {}
}
