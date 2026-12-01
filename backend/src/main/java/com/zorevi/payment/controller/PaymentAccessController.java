
package com.zorevi.payment.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.zorevi.payment.entity.EmailOtp;
import com.zorevi.payment.entity.SmsOtp;
import com.zorevi.payment.repository.EmailOtpRepository;
import com.zorevi.payment.repository.SmsOtpRepository;

@RestController
@RequestMapping("/api/payment-access")
@CrossOrigin(origins = "*")
public class PaymentAccessController {

    private final EmailOtpRepository emailOtpRepository;
    private final SmsOtpRepository smsOtpRepository;

    public PaymentAccessController(
            EmailOtpRepository emailOtpRepository,
            SmsOtpRepository smsOtpRepository) {

        this.emailOtpRepository = emailOtpRepository;
        this.smsOtpRepository = smsOtpRepository;
    }

    @GetMapping("/{customerId}")
    public ResponseEntity<?> checkPaymentAccess(
            @PathVariable Long customerId) {

        EmailOtp emailOtp = emailOtpRepository
                .findTopByCustomerIdOrderByIdDesc(customerId)
                .orElse(null);

        SmsOtp smsOtp = smsOtpRepository
                .findTopByCustomerIdOrderByIdDesc(customerId)
                .orElse(null);

        boolean emailVerified =
                emailOtp != null && emailOtp.isVerified();

        boolean mobileVerified =
                smsOtp != null && smsOtp.isVerified();

        boolean paymentAllowed =
                emailVerified && mobileVerified;

        return ResponseEntity.ok(Map.of(
                "customerId", customerId,
                "emailVerified", emailVerified,
                "mobileVerified", mobileVerified,
                "paymentAllowed", paymentAllowed,
                "message", paymentAllowed
                        ? "Both verifications completed. You may proceed."
                        : "Complete both email and mobile verification first."
        ));
    }
}
