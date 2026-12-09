package com.zorevi.admin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "admin_action_audit")
public class AdminActionAuditEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(name = "actor_id") private UUID actorId;
    @Column(name = "actor_email", nullable = false, length = 320) private String actorEmail;
    @Column(nullable = false, length = 80) private String action;
    @Column(name = "entity_type", nullable = false, length = 60) private String entityType;
    @Column(name = "entity_reference", length = 160) private String entityReference;
    @Column(name = "details_json", nullable = false, columnDefinition = "text") private String detailsJson;
    @Column(name = "created_at", nullable = false) private Instant createdAt;

    protected AdminActionAuditEntity() {}
    public AdminActionAuditEntity(UUID actorId, String actorEmail, String action, String entityType, String entityReference, String detailsJson) {
        this.actorId = actorId; this.actorEmail = actorEmail; this.action = action; this.entityType = entityType;
        this.entityReference = entityReference; this.detailsJson = detailsJson; this.createdAt = Instant.now();
    }
    public UUID getId() { return id; }
    public UUID getActorId() { return actorId; }
    public String getActorEmail() { return actorEmail; }
    public String getAction() { return action; }
    public String getEntityType() { return entityType; }
    public String getEntityReference() { return entityReference; }
    public String getDetailsJson() { return detailsJson; }
    public Instant getCreatedAt() { return createdAt; }
}
