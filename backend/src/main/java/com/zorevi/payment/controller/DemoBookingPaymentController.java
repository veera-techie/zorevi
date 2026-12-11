package com.zorevi.payment.controller;

import com.zorevi.payment.dto.BookingPaymentDtos.PaymentResultResponse;
import com.zorevi.payment.service.BookingPaymentService;
import com.zorevi.user.entity.UserEntity;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/demo/booking-payments")
public class DemoBookingPaymentController {
    private final BookingPaymentService service;
    public DemoBookingPaymentController(BookingPaymentService service) { this.service = service; }

    @PostMapping("/{attemptId}/result")
    public PaymentResultResponse result(Authentication auth, @PathVariable UUID attemptId,
            @RequestBody Map<String, String> body) {
        if (auth == null || !(auth.getPrincipal() instanceof UserEntity user)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to complete this demo payment.");
        return service.completeDemo(user, attemptId, body.get("simulationOutcome"));
    }
}
