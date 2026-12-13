package com.zorevi.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "booking_payment_attempts")
public class BookingPaymentAttemptEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(name = "booking_id", nullable = false) private UUID bookingId;
    @Column(name = "booking_reference", nullable = false, length = 64) private String bookingReference;
    @Column(name = "customer_id", nullable = false) private UUID customerId;
    @Column(name = "payment_stage", nullable = false, length = 16) private String paymentStage;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal amount;
    @Column(nullable = false, length = 3) private String currency = "INR";
    @Column(nullable = false, length = 40) private String provider;
    @Column(name = "payment_method", length = 40) private String paymentMethod;
    @Column(nullable = false, length = 20) private String status = "PENDING";
    @Column(name = "transaction_reference", length = 160) private String transactionReference;
    @Column(name = "provider_event_id", unique = true, length = 180) private String providerEventId;
    @Column(name = "idempotency_key", length = 120) private String idempotencyKey;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    @Column(name = "verified_at") private Instant verifiedAt;

    protected BookingPaymentAttemptEntity() {}
    public BookingPaymentAttemptEntity(UUID bookingId, String bookingReference, UUID customerId,
            String paymentStage, BigDecimal amount, String provider, String paymentMethod) {
        this.bookingId = bookingId; this.bookingReference = bookingReference; this.customerId = customerId;
        this.paymentStage = paymentStage; this.amount = amount; this.provider = provider;
        this.paymentMethod = paymentMethod; this.createdAt = Instant.now(); this.updatedAt = this.createdAt;
    }
    public void verify(String eventId, String transactionReference) {
        this.status = "SUCCEEDED"; this.providerEventId = eventId;
        this.transactionReference = transactionReference; this.verifiedAt = Instant.now(); this.updatedAt = this.verifiedAt;
    }
    public void fail(String eventId, String transactionReference) {
        this.status = "FAILED"; this.providerEventId = eventId;
        this.transactionReference = transactionReference; this.verifiedAt = Instant.now(); this.updatedAt = this.verifiedAt;
    }
    public UUID getId() { return id; }
    public UUID getBookingId() { return bookingId; }
    public String getBookingReference() { return bookingReference; }
    public UUID getCustomerId() { return customerId; }
    public String getPaymentStage() { return paymentStage; }
    public BigDecimal getAmount() { return amount; }
    public String getCurrency() { return currency; }
    public String getProvider() { return provider; }
    public String getPaymentMethod() { return paymentMethod; }
    public String getStatus() { return status; }
    public String getTransactionReference() { return transactionReference; }
    public String getProviderEventId() { return providerEventId; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getVerifiedAt() { return verifiedAt; }
}
