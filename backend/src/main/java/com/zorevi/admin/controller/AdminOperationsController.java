package com.zorevi.admin.controller;

import com.zorevi.admin.dto.AdminOperationDtos.*;
import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.admin.service.AdminOperationsService;
import com.zorevi.booking.dto.BookingDtos.BookingResponse;
import com.zorevi.booking.dto.BookingDtos.CancelRequest;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.service.BookingCancellationRefundService;
import com.zorevi.booking.service.BookingNoShowService;
import com.zorevi.booking.service.BookingService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminOperationsController {
    private final AdminOperationsService operations;
    private final AdminActionAuditService audit;
    private final BookingCancellationRefundService cancellationRefundService;
    private final BookingNoShowService noShowService;
    private final BookingService bookingService;

    public AdminOperationsController(
            AdminOperationsService operations,
            AdminActionAuditService audit,
            BookingCancellationRefundService cancellationRefundService,
            BookingNoShowService noShowService,
            BookingService bookingService) {
        this.operations = operations;
        this.audit = audit;
        this.cancellationRefundService = cancellationRefundService;
        this.noShowService = noShowService;
        this.bookingService = bookingService;
    }

    @GetMapping("/audit-logs")
    public AuditPage auditLogs(Authentication auth,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String entityType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        user(auth);
        return audit.list(action, entityType, page, size);
    }

    @GetMapping("/reports/{report}")
    public ResponseEntity<String> report(Authentication auth, @PathVariable String report) {
        String csv = operations.export(user(auth), report);
        String safeReport = report.replaceAll("[^A-Za-z0-9_-]", "").toLowerCase(Locale.ROOT);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"zorevi-" + safeReport + ".csv\"")
                .body(csv);
    }

    @GetMapping("/operations/summary")
    public AdminOperationsSummary operationsSummary(Authentication auth) {
        return operations.summary(user(auth));
    }

    @GetMapping("/accounts/{id}/details")
    public AccountDetailsResponse accountDetails(Authentication auth, @PathVariable UUID id) {
        return operations.accountDetails(user(auth), id);
    }

    @PatchMapping("/accounts/{id}/status")
    public ResponseEntity<Void> accountStatus(Authentication auth, @PathVariable UUID id,
            @Valid @RequestBody AccountStatusRequest body) {
        operations.setAccountEnabled(user(auth), id, body);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping({"/personal-stylists/{id}/visibility", "/designers/{id}/visibility"})
    public ResponseEntity<Void> designerVisibility(Authentication auth, @PathVariable UUID id,
            @Valid @RequestBody DesignerVisibilityRequest body) {
        operations.setDesignerVisibility(user(auth), id, body);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/accounts/{id}/notify")
    public ResponseEntity<Void> sendAccountNotice(Authentication auth, @PathVariable UUID id,
            @Valid @RequestBody AdminNoticeRequest body) {
        operations.sendAccountNotice(user(auth), id, body);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/refunds")
    public RecordPage<RefundItem> refunds(Authentication auth,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return operations.listRefunds(user(auth), status, search, page, size);
    }

    @PostMapping("/refunds")
    public RefundItem createRefund(Authentication auth, @Valid @RequestBody RefundCreateRequest body) {
        return operations.createRefund(user(auth), body);
    }

    @PatchMapping("/refunds/{id}")
    public RefundItem updateRefund(Authentication auth, @PathVariable UUID id,
            @Valid @RequestBody MoneyActionRequest body) {
        return operations.updateRefund(user(auth), id, body);
    }

    @PostMapping("/refunds/{id}/retry")
    public RefundItem retryRefund(Authentication auth, @PathVariable UUID id,
            @RequestBody(required = false) MoneyActionRequest body) {
        BookingRefundEntity retried = cancellationRefundService.retryFailedRefund(
                user(auth), id, body == null ? null : body.providerReference());
        return operations.refundItem(retried);
    }

    @GetMapping("/grace-cancellations")
    public List<GraceCancellationRecord> graceCancellations(Authentication auth) {
        return operations.listGraceCancellations(user(auth));
    }

    @GetMapping("/no-shows")
    public List<NoShowRecord> noShows(Authentication auth) {
        return operations.listNoShows(user(auth));
    }

    @PostMapping("/bookings/{reference}/no-show-verify")
    public BookingResponse verifyNoShow(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody NoShowVerificationRequest body) {
        BookingEntity updated = noShowService.adminVerifyCustomerNoShow(
                user(auth), reference, body.confirmNoShow(), body.deductCommission(),
                body.refundCustomerInstead(), body.note());
        return bookingService.response(updated);
    }

    @PostMapping("/bookings/{reference}/cancel-override")
    public BookingResponse adminCancelOverride(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody AdminCancelOverrideRequest body) {
        BookingEntity updated = cancellationRefundService.cancel(
                user(auth), reference,
                new CancelRequest(body.reason(), body.refundMethod(), "ADMIN-OVR-" + reference, true),
                null);
        return bookingService.response(updated);
    }

    @GetMapping("/payouts")
    public RecordPage<PayoutItem> payouts(Authentication auth,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return operations.listPayouts(user(auth), status, search, page, size);
    }

    @PostMapping("/payouts")
    public PayoutItem createPayout(Authentication auth, @Valid @RequestBody PayoutCreateRequest body) {
        return operations.createPayout(user(auth), body);
    }

    @PatchMapping("/payouts/{id}")
    public PayoutItem updatePayout(Authentication auth, @PathVariable UUID id,
            @Valid @RequestBody MoneyActionRequest body) {
        return operations.updatePayout(user(auth), id, body);
    }

    private UserEntity user(Authentication a) {
        if (a == null || !(a.getPrincipal() instanceof UserEntity u)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access admin tools.");
        }
        return u;
    }
}
