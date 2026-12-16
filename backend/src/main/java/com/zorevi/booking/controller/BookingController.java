package com.zorevi.booking.controller;

import com.zorevi.admin.dto.AdminOperationDtos.RefundItem;
import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.booking.dto.BookingDtos.*;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.service.BookingCancellationRefundService;
import com.zorevi.booking.service.BookingNoShowService;
import com.zorevi.booking.service.BookingRecoveryService;
import com.zorevi.booking.service.BookingService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.repository.UserRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService service;
    private final BookingCancellationRefundService cancellationService;
    private final BookingNoShowService noShowService;
    private final BookingRecoveryService recoveryService;
    private final UserRepository users;

    public BookingController(
            BookingService service,
            BookingCancellationRefundService cancellationService,
            BookingNoShowService noShowService,
            BookingRecoveryService recoveryService,
            UserRepository users) {
        this.service = service;
        this.cancellationService = cancellationService;
        this.noShowService = noShowService;
        this.recoveryService = recoveryService;
        this.users = users;
    }

    @GetMapping
    public List<BookingResponse> list(Authentication auth) {
        return service.list(user(auth));
    }

    @PostMapping
    public BookingResponse create(Authentication auth, @Valid @RequestBody CreateBookingRequest request) {
        return service.create(user(auth), request);
    }

    @PostMapping("/group")
    public List<BookingResponse> createGroup(Authentication auth, @Valid @RequestBody CreateGroupBookingRequest request) {
        return service.createGroup(user(auth), request);
    }

    @GetMapping("/{reference}")
    public BookingResponse get(Authentication auth, @PathVariable String reference) {
        return service.get(user(auth), reference);
    }

    @GetMapping("/{reference}/history")
    public List<HistoryResponse> history(Authentication auth, @PathVariable String reference) {
        return service.getHistory(user(auth), reference);
    }

    @GetMapping("/{reference}/cancellation-eligibility")
    public CancellationEligibilityResponse cancellationEligibility(Authentication auth, @PathVariable String reference) {
        return cancellationService.getEligibility(user(auth), reference);
    }

    @GetMapping("/{reference}/refunds")
    public List<RefundItem> bookingRefunds(Authentication auth, @PathVariable String reference) {
        return cancellationService.listBookingRefunds(user(auth), reference).stream()
                .map(this::toRefundItem)
                .toList();
    }

    @PostMapping("/{reference}/accept")
    public BookingResponse accept(Authentication auth, @PathVariable String reference) {
        return service.accept(user(auth), reference);
    }

    @PostMapping("/{reference}/select-stylist")
    public BookingResponse selectStylist(Authentication auth, @PathVariable String reference) {
        return service.selectFromGroup(user(auth), reference);
    }

    @PostMapping("/{reference}/decline")
    public BookingResponse decline(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody DeclineRequest request) {
        return service.decline(user(auth), reference, request);
    }

    @PostMapping("/{reference}/propose")
    public BookingResponse propose(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody ProposeSlotRequest request) {
        return service.propose(user(auth), reference, request);
    }

    @PostMapping("/{reference}/accept-proposal")
    public BookingResponse acceptProposal(Authentication auth, @PathVariable String reference) {
        return service.acceptProposal(user(auth), reference);
    }

    @PostMapping("/{reference}/request-reschedule")
    public BookingResponse requestReschedule(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody RescheduleRequest request) {
        return service.requestReschedule(user(auth), reference, request);
    }

    @PostMapping("/{reference}/reschedule-decision")
    public BookingResponse decideReschedule(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody RescheduleDecisionRequest request) {
        return service.decideReschedule(user(auth), reference, request);
    }

    @PostMapping("/{reference}/cancel")
    public BookingResponse cancel(Authentication auth, @PathVariable String reference,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody(required = false) CancelRequest request) {
        return service.cancel(user(auth), reference, request == null ? new CancelRequest(null) : request, idempotencyKey);
    }

    @PostMapping("/{reference}/check-in")
    public BookingResponse checkIn(Authentication auth, @PathVariable String reference) {
        BookingEntity updated = noShowService.stylistCheckIn(user(auth), reference);
        return service.response(updated);
    }

    @PostMapping("/{reference}/no-show-report")
    public BookingResponse reportNoShow(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody(required = false) NoShowReportRequest request) {
        UserEntity actor = user(auth);
        String note = request == null ? null : request.note();
        BookingEntity updated = actor.getRoles().contains(com.zorevi.user.entity.UserRole.PERSONAL_STYLIST)
                ? noShowService.reportCustomerNoShow(actor, reference, note)
                : noShowService.reportStylistNoShow(actor, reference, note);
        return service.response(updated);
    }

    @GetMapping("/{reference}/reassignment-options")
    public List<ReassignmentOptionResponse> reassignmentOptions(Authentication auth, @PathVariable String reference) {
        return recoveryService.getReassignmentOptions(user(auth), reference);
    }

    @PostMapping("/{reference}/reassignment-choice")
    public BookingResponse reassignmentChoice(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody ReassignmentChoiceRequest request) {
        BookingEntity updated = recoveryService.resolveCustomerChoice(user(auth), reference, request);
        return service.response(updated);
    }

    @PostMapping("/{reference}/complete")
    public BookingResponse complete(Authentication auth, @PathVariable String reference) {
        return service.complete(user(auth), reference);
    }

    private RefundItem toRefundItem(BookingRefundEntity r) {
        UserEntity c = users.findById(r.getCustomerId()).orElse(null);
        UserEntity d = users.findById(r.getDesignerId()).orElse(null);
        return new RefundItem(r.getId(), r.getBookingReference(), r.getCustomerId(), c == null ? "Unknown" : c.getFullName(),
                r.getDesignerId(), d == null ? "Unknown" : d.getFullName(), r.getAmount(), r.getReason(), r.getStatus(),
                r.getProviderReference(), r.getRefundMethod(), r.getPolicyReason(), r.getDesignerCompensation(),
                r.getCreatedAt(), r.getUpdatedAt());
    }

    private UserEntity user(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access bookings.");
        }
        return user;
    }
}
