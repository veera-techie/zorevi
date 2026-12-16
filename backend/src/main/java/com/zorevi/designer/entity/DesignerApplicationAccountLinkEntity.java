package com.zorevi.designer.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "personal_stylist_application_account_links")
public class DesignerApplicationAccountLinkEntity {
    @Id
    @Column(name = "application_id", nullable = false, length = 64)
    private String applicationId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "linked_at", nullable = false)
    private Instant linkedAt;

    protected DesignerApplicationAccountLinkEntity() {}

    public DesignerApplicationAccountLinkEntity(String applicationId, UUID userId, Instant linkedAt) {
        this.applicationId = applicationId;
        this.userId = userId;
        this.linkedAt = linkedAt;
    }

    public String getApplicationId() { return applicationId; }
    public UUID getUserId() { return userId; }
    public Instant getLinkedAt() { return linkedAt; }
}
