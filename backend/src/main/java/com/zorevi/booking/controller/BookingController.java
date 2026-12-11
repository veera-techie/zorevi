package com.zorevi.booking.controller;

import com.zorevi.booking.dto.BookingDtos.*;
import com.zorevi.booking.service.BookingService;
import com.zorevi.admin.service.AdminOperationsService;
import com.zorevi.admin.dto.AdminOperationDtos.PayoutDetailsRequest;
import com.zorevi.admin.dto.AdminOperationDtos.PayoutItem;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService service;
    private final AdminOperationsService adminOperations;
    public BookingController(BookingService service, AdminOperationsService adminOperations) { this.service = service; this.adminOperations = adminOperations; }
    @GetMapping public List<BookingResponse> list(Authentication auth) { return service.list(user(auth)); }
    @PostMapping public BookingResponse create(Authentication auth, @Valid @RequestBody CreateBookingRequest request) { return service.create(user(auth), request); }
    @GetMapping("/{reference}") public BookingResponse get(Authentication auth, @PathVariable String reference) { return service.get(user(auth), reference); }
    @GetMapping("/{reference}/history") public List<HistoryResponse> history(Authentication auth, @PathVariable String reference) { return service.getHistory(user(auth), reference); }
    @PostMapping("/{reference}/accept") public BookingResponse accept(Authentication auth, @PathVariable String reference) { return service.accept(user(auth), reference); }
    @PostMapping("/{reference}/decline") public BookingResponse decline(Authentication auth, @PathVariable String reference, @Valid @RequestBody DeclineRequest request) { return service.decline(user(auth), reference, request); }
    @PostMapping("/{reference}/propose") public BookingResponse propose(Authentication auth, @PathVariable String reference, @Valid @RequestBody ProposeSlotRequest request) { return service.propose(user(auth), reference, request); }
    @PostMapping("/{reference}/accept-proposal") public BookingResponse acceptProposal(Authentication auth, @PathVariable String reference) { return service.acceptProposal(user(auth), reference); }
    @PostMapping("/{reference}/request-reschedule") public BookingResponse requestReschedule(Authentication auth,@PathVariable String reference,@Valid @RequestBody ProposeSlotRequest request){return service.requestReschedule(user(auth),reference,request);}
    @PostMapping("/{reference}/cancel") public BookingResponse cancel(Authentication auth, @PathVariable String reference, @Valid @RequestBody(required = false) CancelRequest request) { return service.cancel(user(auth), reference, request == null ? new CancelRequest(null,null) : request); }
    @PostMapping("/{reference}/complete") public BookingResponse complete(Authentication auth, @PathVariable String reference) { return service.complete(user(auth), reference); }
    @PostMapping("/{reference}/payout-request") public PayoutItem payoutRequest(Authentication auth,@PathVariable String reference,@Valid @RequestBody PayoutDetailsRequest request){return adminOperations.requestPayout(user(auth),reference,request);}
    private UserEntity user(Authentication auth) { if (auth == null || !(auth.getPrincipal() instanceof UserEntity user)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access bookings."); return user; }
}
