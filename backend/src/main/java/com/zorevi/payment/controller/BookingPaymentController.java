package com.zorevi.payment.controller;

import com.zorevi.payment.dto.BookingPaymentDtos.*;
import com.zorevi.payment.service.BookingPaymentService;
import com.zorevi.user.entity.UserEntity;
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
@RequestMapping("/api/bookings/{reference}/payments")
public class BookingPaymentController {
    private final BookingPaymentService service;
    public BookingPaymentController(BookingPaymentService service) { this.service = service; }

    @PostMapping
    public PaymentAttemptResponse create(Authentication auth, @PathVariable String reference,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody CreateIntentRequest request) {
        return service.createIntent(user(auth), reference, request, idempotencyKey);
    }

    @GetMapping
    public List<PaymentAttemptResponse> list(Authentication auth, @PathVariable String reference) {
        return service.list(user(auth), reference);
    }

    private UserEntity user(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access booking payments.");
        }
        return user;
    }
}
