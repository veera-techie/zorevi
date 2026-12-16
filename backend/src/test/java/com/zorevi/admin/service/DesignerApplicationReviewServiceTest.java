package com.zorevi.admin.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.zorevi.admin.dto.DesignerApplicationReviewDtos.ReviewResponse;
import com.zorevi.admin.repository.DesignerApplicationReviewRepository;
import com.zorevi.designer.entity.DesignerApplicationAccountLinkEntity;
import com.zorevi.designer.entity.DesignerApplicationEntity;
import com.zorevi.designer.repository.DesignerApplicationAccountLinkRepository;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.designer.service.DesignerApplicationFileStorage;
import com.zorevi.designer.service.DesignerProfileService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import tools.jackson.databind.json.JsonMapper;

class DesignerApplicationReviewServiceTest {
    private DesignerApplicationRepository applications;
    private DesignerApplicationAccountLinkRepository links;
    private UserRepository users;
    private DesignerApplicationReviewRepository reviews;
    private DesignerProfileService designerProfiles;
    private AdminActionAuditService audit;
    private DesignerApplicationReviewService service;

    @BeforeEach
    void setUp() {
        applications = mock(DesignerApplicationRepository.class);
        links = mock(DesignerApplicationAccountLinkRepository.class);
        users = mock(UserRepository.class);
        reviews = mock(DesignerApplicationReviewRepository.class);
        designerProfiles = mock(DesignerProfileService.class);
        audit = mock(AdminActionAuditService.class);
        service = new DesignerApplicationReviewService(
                applications, links, users, reviews, JsonMapper.builder().build(),
                new DesignerApplicationFileStorage("./data/designer-applications"),
                designerProfiles, audit);
    }

    @Test
    void approvalReplacesApplicantRoleWithExclusiveDesignerRole() {
        Instant now = Instant.now();
        UUID adminId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        UserEntity admin = new UserEntity("Admin", "admin@zorevi.in", "admin", "hash", now, UserRole.ADMIN);
        ReflectionTestUtils.setField(admin, "id", adminId);

        UserEntity applicant = new UserEntity("Aarohi", "aarohi@example.com", "aaroh", "hash", now, UserRole.DESIGNER_APPLICANT);
        ReflectionTestUtils.setField(applicant, "id", applicantId);
        applicant.verifyEmail(now);

        DesignerApplicationEntity application = new DesignerApplicationEntity(
                "DSN-2026-1001", "Aarohi", "+91 90000 00000", "aarohi@example.com",
                "Road 1", "Hyderabad", "[\"Bridal\"]", "5 years", new BigDecimal("500.00"),
                null, "[]", "PENDING_REVIEW", now);

        when(applications.findById("DSN-2026-1001")).thenReturn(Optional.of(application));
        when(applications.existsByEmailIgnoreCaseAndStatusIgnoreCaseAndApplicationIdNot("aarohi@example.com", "APPROVED", "DSN-2026-1001"))
                .thenReturn(false);
        when(links.findByApplicationId("DSN-2026-1001"))
                .thenReturn(Optional.of(new DesignerApplicationAccountLinkEntity("DSN-2026-1001", applicantId, now)));
        when(users.findById(applicantId)).thenReturn(Optional.of(applicant));
        when(users.findById(adminId)).thenReturn(Optional.of(admin));
        when(users.existsByDesignerCode(any())).thenReturn(true, false);

        ReviewResponse response = service.review("DSN-2026-1001", adminId, "APPROVE", "Looks great");

        assertEquals("APPROVED", response.status());
        assertTrue(response.designerSignInEnabled());
        assertEquals(Set.of(UserRole.PERSONAL_STYLIST), applicant.getRoles());
        assertTrue(applicant.getDesignerCode().matches("^ZFD-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        verify(users, times(2)).existsByDesignerCode(any());
        verify(users).save(applicant);
        verify(designerProfiles).createFromApprovedApplication(applicant, application);
    }

    @Test
    void rejectAndRequestChangesDoNotGrantCustomerOrAdminRoles() {
        Instant now = Instant.now();
        UUID adminId = UUID.randomUUID();
        UserEntity admin = new UserEntity("Admin", "admin@zorevi.in", "admin", "hash", now, UserRole.ADMIN);
        ReflectionTestUtils.setField(admin, "id", adminId);
        UserEntity applicant = new UserEntity("Aarohi", "aarohi@example.com", "aaroh", "hash", now, UserRole.DESIGNER_APPLICANT);

        DesignerApplicationEntity application = new DesignerApplicationEntity(
                "DSN-2026-1002", "Aarohi", "+91 90000 00000", "aarohi@example.com",
                "Road 1", "Hyderabad", "[\"Bridal\"]", "5 years", new BigDecimal("500.00"),
                null, "[]", "PENDING_REVIEW", now);

        when(applications.findById("DSN-2026-1002")).thenReturn(Optional.of(application));
        when(users.findById(adminId)).thenReturn(Optional.of(admin));

        service.review("DSN-2026-1002", adminId, "REQUEST_CHANGES", "Add portfolio");
        assertEquals("CHANGES_REQUESTED", application.getStatus());
        assertEquals(Set.of(UserRole.PERSONAL_STYLIST_APPLICANT), applicant.getRoles());

        service.review("DSN-2026-1002", adminId, "REJECT", "Insufficient docs");
        assertEquals("REJECTED", application.getStatus());
        assertEquals(Set.of(UserRole.PERSONAL_STYLIST_APPLICANT), applicant.getRoles());
    }
}
