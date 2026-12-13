package com.zorevi.chat.entity;

import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "booking_chat_messages")
public class BookingChatMessageEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "booking_id", nullable = false)
    private UUID bookingId;

    @Column(name = "sender_id", nullable = false)
    private UUID senderId;

    @Column(nullable = false, length = 4000)
    private String message;

    @Column(name = "delivered_at")
    private Instant deliveredAt;

    @Column(name = "read_at")
    private Instant readAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected BookingChatMessageEntity() {}

    public BookingChatMessageEntity(UUID bookingId, UUID senderId, String message) {
        this.bookingId = bookingId;
        this.senderId = senderId;
        this.message = message;
        this.createdAt = Instant.now();
        this.deliveredAt = this.createdAt;
    }

    public void markDelivered(Instant now) {
        if (this.deliveredAt == null) {
            this.deliveredAt = now == null ? Instant.now() : now;
        }
    }

    public void markRead(Instant now) {
        Instant ts = now == null ? Instant.now() : now;
        if (this.deliveredAt == null) {
            this.deliveredAt = ts;
        }
        if (this.readAt == null) {
            this.readAt = ts;
        }
    }

    public UUID getId() { return id; }
    public UUID getBookingId() { return bookingId; }
    public UUID getSenderId() { return senderId; }
    public String getMessage() { return message; }
    public Instant getDeliveredAt() { return deliveredAt; }
    public Instant getReadAt() { return readAt; }
    public Instant getCreatedAt() { return createdAt; }
}
