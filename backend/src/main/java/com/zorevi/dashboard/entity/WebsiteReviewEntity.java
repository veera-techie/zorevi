package com.zorevi.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "website_reviews")
public class WebsiteReviewEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "booking_id", nullable = false, unique = true)
    private UUID bookingId;
    @Column(name = "customer_id", nullable = false)
    private UUID customerId;
    @Column(nullable = false)
    private short rating;
    @Column(nullable = false, columnDefinition = "text")
    private String comment;
    @Column(name = "moderation_status", nullable = false, length = 20)
    private String moderationStatus = "PENDING";
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WebsiteReviewEntity() {}

    public WebsiteReviewEntity(UUID bookingId, UUID customerId, int rating, String comment) {
        this.bookingId = bookingId;
        this.customerId = customerId;
        this.rating = (short) rating;
        this.comment = comment;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void moderate(String status) {
        this.moderationStatus = status;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getBookingId() { return bookingId; }
    public UUID getCustomerId() { return customerId; }
    public short getRating() { return rating; }
    public String getComment() { return comment; }
    public String getModerationStatus() { return moderationStatus; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
