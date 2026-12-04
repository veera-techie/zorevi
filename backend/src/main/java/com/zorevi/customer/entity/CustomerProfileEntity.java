package com.zorevi.customer.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "customer_profiles")
public class CustomerProfileEntity {
    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "phone_number", length = 40)
    private String phoneNumber;

    @Column(length = 160)
    private String city;

    @Column(name = "style_preferences_json", nullable = false, columnDefinition = "text")
    private String stylePreferencesJson = "[]";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CustomerProfileEntity() {}

    public CustomerProfileEntity(UUID userId, Instant now) {
        this.userId = userId;
        this.stylePreferencesJson = "[]";
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void update(String phoneNumber, String city, String stylePreferencesJson, Instant now) {
        this.phoneNumber = phoneNumber;
        this.city = city;
        this.stylePreferencesJson = stylePreferencesJson;
        this.updatedAt = now;
    }

    public UUID getUserId() { return userId; }
    public String getPhoneNumber() { return phoneNumber; }
    public String getCity() { return city; }
    public String getStylePreferencesJson() { return stylePreferencesJson; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
