
package com.zorevi.payment.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.zorevi.payment.entity.Customer;
import com.zorevi.payment.entity.Payment;
import com.zorevi.payment.repository.CustomerRepository;
import com.zorevi.payment.repository.EmailOtpRepository;
import com.zorevi.payment.repository.PaymentRepository;
import com.zorevi.payment.repository.SmsOtpRepository;
import com.zorevi.payment.service.PaymentReceiptService;
import com.zorevi.payment.service.PaymentService;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;
    private final CustomerRepository customerRepository;
    private final EmailOtpRepository emailOtpRepository;
    private final SmsOtpRepository smsOtpRepository;
    private final PaymentReceiptService paymentReceiptService;

    public PaymentController(
            PaymentService paymentService,
            PaymentRepository paymentRepository,
            CustomerRepository customerRepository,
            EmailOtpRepository emailOtpRepository,
            SmsOtpRepository smsOtpRepository,
            PaymentReceiptService paymentReceiptService) {

        this.paymentService = paymentService;
        this.paymentRepository = paymentRepository;
        this.customerRepository = customerRepository;
        this.emailOtpRepository = emailOtpRepository;
        this.smsOtpRepository = smsOtpRepository;
        this.paymentReceiptService = paymentReceiptService;
    }

    // Create a demo payment and generate a receipt on success.
    @PostMapping
    public ResponseEntity<?> createPayment(
            @RequestBody Map<String, String> request) {

        try {
            String customerIdText = request.get("customerId");

            if (customerIdText == null || customerIdText.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of(
                                "message", "Customer ID is required."
                        ));
            }

            Long customerId = Long.parseLong(customerIdText);

            Customer customer = customerRepository.findById(customerId)
                    .orElse(null);

            if (customer == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of(
                                "message", "Customer not found."
                        ));
            }

            var emailOtp = emailOtpRepository
                    .findTopByCustomerIdOrderByIdDesc(customerId)
                    .orElse(null);

            if (emailOtp == null || !emailOtp.isVerified()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "message", "Please verify your email OTP first."
                        ));
            }

            var smsOtp = smsOtpRepository
                    .findTopByCustomerIdOrderByIdDesc(customerId)
                    .orElse(null);

            if (smsOtp == null || !smsOtp.isVerified()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "message", "Please verify your SMS OTP first."
                        ));
            }

            Payment payment = paymentService.createPayment(
                    customerId, request);

            Map<String, Object> response = new LinkedHashMap<>();

            response.put("message", "Payment record created");
            response.put("demoMode", true);
            response.put("paymentId", payment.getId());
            response.put("customerId", payment.getCustomerId());
            response.put("amount", payment.getAmount());
            response.put("paymentMethod", payment.getPaymentMethod());
            response.put("paymentStatus", payment.getPaymentStatus());
            response.put(
                    "clearanceStatus",
                    payment.getClearanceStatus() == null
                            ? "NOT_APPLICABLE"
                            : payment.getClearanceStatus()
            );

            response.put(
                    "notice",
                    "Demo payment only. No real money was transferred."
            );

            // Generate a receipt for EVERY successful payment method.
            if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {

                var receipt = paymentReceiptService
                        .generateReceipt(payment.getId());

                response.put("receipt", receipt);
                response.put("receiptGenerated", true);

            } else {
                response.put("receiptGenerated", false);
                response.put(
                        "receiptMessage",
                        "A receipt will be available if the payment succeeds."
                );
            }

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(response);

        } catch (NumberFormatException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid customer ID."));

        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Unable to create payment. Check the STS Console."
                    ));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllPayments() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPaymentById(
            @PathVariable Long id) {

        return paymentRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of(
                                        "message", "Payment not found."
                                )));
    }
}
