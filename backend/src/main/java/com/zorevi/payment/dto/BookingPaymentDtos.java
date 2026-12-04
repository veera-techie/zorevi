package com.zorevi.payment.dto;

import com.zorevi.booking.dto.BookingDtos.BookingResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class BookingPaymentDtos {
    private BookingPaymentDtos() {}
    public record CreateIntentRequest(@NotBlank String stage, @Size(max = 40) String paymentMethod) {}
    public record PaymentAttemptResponse(UUID id, String bookingReference, String stage, BigDecimal amount,
            String currency, String provider, String paymentMethod, String status, String transactionReference,
            Instant createdAt, Instant verifiedAt) {}
    public record PaymentResultResponse(boolean demoMode, PaymentAttemptResponse payment, BookingResponse booking) {}
    public record ProviderWebhookRequest(@NotBlank String eventId, @NotBlank String paymentAttemptId,
            @NotBlank String status, BigDecimal amount, String currency,
            String transactionReference) {}
}
