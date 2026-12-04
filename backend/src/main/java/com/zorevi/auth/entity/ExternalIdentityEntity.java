package com.zorevi.auth.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "external_identities")
public class ExternalIdentityEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(nullable = false, length = 40) private String provider;
    @Column(name = "provider_subject", nullable = false, length = 255) private String providerSubject;
    @Column(name = "provider_email", nullable = false, length = 320) private String providerEmail;
    @Column(name = "linked_at", nullable = false) private Instant linkedAt;
    protected ExternalIdentityEntity() {}
    public ExternalIdentityEntity(UUID userId, String provider, String subject, String email, Instant linkedAt) {
        this.userId = userId; this.provider = provider; this.providerSubject = subject;
        this.providerEmail = email; this.linkedAt = linkedAt;
    }
    public UUID getUserId() { return userId; }
    public String getProviderSubject() { return providerSubject; }
}
