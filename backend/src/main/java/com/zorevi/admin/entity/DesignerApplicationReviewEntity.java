package com.zorevi.admin.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "personal_stylist_application_reviews")
public class DesignerApplicationReviewEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "application_id", nullable = false, length = 64)
    private String applicationId;
    @Column(name = "admin_user_id", nullable = false)
    private UUID adminUserId;
    @Column(name = "previous_status", nullable = false, length = 40)
    private String previousStatus;
    @Column(name = "new_status", nullable = false, length = 40)
    private String newStatus;
    @Column(length = 2000)
    private String note;
    @Column(name = "reviewed_at", nullable = false)
    private Instant reviewedAt;

    protected DesignerApplicationReviewEntity() {}

    public DesignerApplicationReviewEntity(String applicationId, UUID adminUserId, String previousStatus,
                                           String newStatus, String note, Instant reviewedAt) {
        this.applicationId = applicationId;
        this.adminUserId = adminUserId;
        this.previousStatus = previousStatus;
        this.newStatus = newStatus;
        this.note = note;
        this.reviewedAt = reviewedAt;
    }
}
