package com.zorevi.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "dashboard_preferences")
public class DashboardPreferenceEntity {
    @Id @Column(name="user_id", nullable=false) private UUID userId;
    @Column(name="preferences_json", nullable=false, columnDefinition="text") private String preferencesJson;
    @Column(name="updated_at", nullable=false) private Instant updatedAt;
    protected DashboardPreferenceEntity() {}
    public DashboardPreferenceEntity(UUID userId, String json) { this.userId=userId; this.preferencesJson=json; this.updatedAt=Instant.now(); }
    public void update(String json) { this.preferencesJson=json; this.updatedAt=Instant.now(); }
    public UUID getUserId(){return userId;} public String getPreferencesJson(){return preferencesJson;} public Instant getUpdatedAt(){return updatedAt;}
}
