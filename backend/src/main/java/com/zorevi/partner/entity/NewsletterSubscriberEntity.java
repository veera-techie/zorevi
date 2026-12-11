package com.zorevi.partner.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "newsletter_subscribers")
public class NewsletterSubscriberEntity {
    @Id
    @Column(nullable = false)
    private UUID id;

    @Column(nullable = false, unique = true, length = 320)
    private String email;

    @Column(name = "subscribed_at", nullable = false)
    private Instant subscribedAt;

    protected NewsletterSubscriberEntity() {}

    public NewsletterSubscriberEntity(String email, Instant subscribedAt) {
        this.id = UUID.randomUUID();
        this.email = email;
        this.subscribedAt = subscribedAt;
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public Instant getSubscribedAt() { return subscribedAt; }
}
