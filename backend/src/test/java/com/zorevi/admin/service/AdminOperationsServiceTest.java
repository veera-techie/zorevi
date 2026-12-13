package com.zorevi.admin.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.admin.dto.AdminOperationDtos.AccountDetailsResponse;
import com.zorevi.admin.dto.AdminOperationDtos.AdminNoticeRequest;
import com.zorevi.admin.dto.AdminOperationDtos.AdminOperationsSummary;
import com.zorevi.admin.dto.AdminOperationDtos.DesignerVisibilityRequest;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.repository.DesignerPayoutRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.BookingReviewRepository;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.service.DesignerProfilePhotoStorage;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class AdminOperationsServiceTest {
    private BookingRepository bookings;
    private BookingPaymentAttemptRepository paymentAttempts;
    private UserRepository users;
    private BookingRefundRepository refunds;
    private DesignerPayoutRepository payouts;
    private AdminActionAuditService audit;
    private UserNotificationRepository notifications;
    private ZorWalletService wallet;
    private PlatformAdminSettingService settings;
    private CustomerProfileRepository customerProfiles;
    private DesignerProfileRepository designerProfiles;
    private BookingReviewRepository reviews;
    private DesignerApplicationRepository applications;
    private DesignerProfilePhotoStorage photoStorage;
    private AdminOperationsService service;
    private UserEntity adminUser;

    @BeforeEach
    void setUp() {
        bookings = mock(BookingRepository.class);
        paymentAttempts = mock(BookingPaymentAttemptRepository.class);
        users = mock(UserRepository.class);
        refunds = mock(BookingRefundRepository.class);
        payouts = mock(DesignerPayoutRepository.class);
        audit = mock(AdminActionAuditService.class);
        notifications = mock(UserNotificationRepository.class);
        wallet = mock(ZorWalletService.class);
        settings = mock(PlatformAdminSettingService.class);
        customerProfiles = mock(CustomerProfileRepository.class);
        designerProfiles = mock(DesignerProfileRepository.class);
        reviews = mock(BookingReviewRepository.class);
        applications = mock(DesignerApplicationRepository.class);
        photoStorage = new DesignerProfilePhotoStorage("./data/designer-applications");

        service = new AdminOperationsService(
                bookings, paymentAttempts, users, refunds, payouts, audit, notifications,
                wallet, settings, customerProfiles, designerProfiles, reviews, applications,
                photoStorage, JsonMapper.builder().build());

        adminUser = new UserEntity("Admin User", "admin@zorevi.in", "hash", Instant.now(), UserRole.ADMIN);
    }

    @Test
    void summaryAggregatesAllMarketplaceOperationCounts() {
        when(users.countByRolesContaining(UserRole.CUSTOMER)).thenReturn(12L);
        when(users.countByRolesContaining(UserRole.DESIGNER)).thenReturn(21L);
        when(bookings.count()).thenReturn(8L);
        when(paymentAttempts.count()).thenReturn(5L);
        when(refunds.count()).thenReturn(2L);
        when(payouts.count()).thenReturn(1L);
        when(bookings.findAllByGraceCancellationEligibleTrueOrderByCreatedAtDesc()).thenReturn(List.of());
        when(bookings.findAllByNoShowStatusInOrderByUpdatedAtDesc(any())).thenReturn(List.of());
        when(applications.countByStatusIgnoreCase("PENDING_REVIEW")).thenReturn(3L);
        when(bookings.sumVerifiedPaidAmounts()).thenReturn(new BigDecimal("4200.00"));

        AdminOperationsSummary summary = service.summary(adminUser);

        assertEquals(12L, summary.customers());
        assertEquals(21L, summary.designers());
        assertEquals(8L, summary.bookings());
        assertEquals(5L, summary.payments());
        assertEquals(2L, summary.refunds());
        assertEquals(1L, summary.payouts());
        assertEquals(3L, summary.pendingApplications());
        assertEquals(new BigDecimal("4200.00"), summary.verifiedPaymentTotal());
    }

    @Test
    void setDesignerVisibilityHidesProfileNotifiesAndAudits() {
        UUID designerId = UUID.randomUUID();
        Instant now = Instant.now();
        UserEntity designer = new UserEntity("Aarohi Mehta", "aarohi@zorevi.in", "hash", now, UserRole.DESIGNER);
        DesignerProfileEntity profile = new DesignerProfileEntity(
                designerId, "app-1", "Aarohi Mehta", "Personal Stylist",
                "+91 90000 00001", "Jubilee Hills", "Hyderabad", "6 years",
                "[]", "[\"Bridal\"]", new BigDecimal("499.00"), null, now);

        when(users.findById(designerId)).thenReturn(Optional.of(designer));
        when(designerProfiles.findById(designerId)).thenReturn(Optional.of(profile));

        service.setDesignerVisibility(adminUser, designerId, new DesignerVisibilityRequest(false, "Quality check"));

        assertFalse(profile.isActive());
        verify(designerProfiles).save(profile);
        verify(notifications).save(any(UserNotificationEntity.class));
        verify(audit).record(eq(adminUser), eq("DESIGNER_HIDDEN"), eq("DESIGNER_PROFILE"), eq(designerId.toString()), any());
    }

    @Test
    void sendAccountNoticePersistsNotificationAndAuditLog() {
        UUID customerId = UUID.randomUUID();
        UserEntity customer = new UserEntity("Veera", "veera@example.com", "hash", Instant.now(), UserRole.CUSTOMER);
        when(users.findById(customerId)).thenReturn(Optional.of(customer));

        service.sendAccountNotice(adminUser, customerId, new AdminNoticeRequest("Account Update", "Please check your booking."));

        verify(notifications).save(any(UserNotificationEntity.class));
        verify(audit).record(eq(adminUser), eq("ADMIN_NOTICE_SENT"), eq("USER"), eq(customerId.toString()), any());
    }

    @Test
    void accountDetailsLoadsDesignerProfileStatsAndAudits() {
        UUID designerId = UUID.randomUUID();
        Instant now = Instant.now();
        UserEntity designer = new UserEntity("Aarohi Mehta", "aarohi@zorevi.in", "hash", now, UserRole.DESIGNER);
        DesignerProfileEntity profile = new DesignerProfileEntity(
                designerId, "app-1", "Aarohi Mehta", "Bridal Stylist",
                "+91 90000 00001", "Banjara Hills", "Hyderabad", "6 years",
                "[]", "[\"Bridal\",\"Festive\"]", new BigDecimal("499.00"), null, now);

        when(users.findById(designerId)).thenReturn(Optional.of(designer));
        when(designerProfiles.findById(designerId)).thenReturn(Optional.of(profile));
        when(bookings.findAllByDesignerIdOrderByCreatedAtDesc(designerId)).thenReturn(List.of());
        when(reviews.findPublicStatsByDesignerIdIn(List.of(designerId))).thenReturn(List.of());
        when(audit.listByEntityReference(designerId.toString())).thenReturn(List.of());

        AccountDetailsResponse details = service.accountDetails(adminUser, designerId);

        assertNotNull(details);
        assertEquals("Aarohi Mehta", details.name());
        assertEquals("Hyderabad", details.city());
        assertEquals(List.of("Bridal", "Festive"), details.specializations());
        assertEquals(new BigDecimal("499.00"), details.startingPrice());
    }
}
