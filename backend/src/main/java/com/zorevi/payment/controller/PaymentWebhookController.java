package com.zorevi.payment.controller;

import tools.jackson.databind.ObjectMapper;
import com.zorevi.payment.dto.BookingPaymentDtos.*;
import com.zorevi.payment.service.BookingPaymentService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/payment-webhooks")
public class PaymentWebhookController {
    private final BookingPaymentService service;
    private final ObjectMapper objectMapper;
    private final String secret;
    public PaymentWebhookController(BookingPaymentService service, ObjectMapper objectMapper,
            @Value("${payment.webhook.secret:}") String secret) {
        this.service = service; this.objectMapper = objectMapper; this.secret = secret;
    }

    @PostMapping("/{provider}")
    public PaymentResultResponse receive(@PathVariable String provider,
            @RequestHeader(value = "X-Payment-Signature", required = false) String signature,
            @RequestBody String rawBody) {
        if (secret == null || secret.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Payment webhook verification is not configured.");
        if (!isValidSignature(rawBody, signature)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid payment webhook signature.");
        try {
            ProviderWebhookRequest result = objectMapper.readValue(rawBody, ProviderWebhookRequest.class);
            return service.handleProviderResult(provider, result);
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment webhook payload.");
        }
    }

    private boolean isValidSignature(String rawBody, String supplied) {
        if (supplied == null || supplied.isBlank()) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8));
            String value = supplied.trim();
            if (value.startsWith("sha256=")) value = value.substring("sha256=".length());
            byte[] actual = HexFormat.of().parseHex(value);
            return MessageDigest.isEqual(expected, actual);
        } catch (Exception exception) {
            return false;
        }
    }
}
