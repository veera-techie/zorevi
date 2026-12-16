package com.zorevi.designer.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "personal_stylist_profiles")
public class DesignerProfileEntity {
    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "application_id", unique = true, length = 64)
    private String applicationId;

    @Column(name = "display_name", nullable = false, length = 160)
    private String displayName;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(nullable = false, length = 2000)
    private String address;

    @Column(nullable = false, length = 160)
    private String city;

    @Column(name = "service_radius", length = 80)
    private String serviceRadius;

    @Column(nullable = false, length = 255)
    private String experience;

    @Column(length = 4000)
    private String bio;

    @Column(name = "skills_json", nullable = false, columnDefinition = "text")
    private String skillsJson;

    @Column(name = "specializations_json", nullable = false, columnDefinition = "text")
    private String specializationsJson;

    @Column(name = "starting_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal startingPrice;

    @Column(name = "portfolio_link", length = 2000)
    private String portfolioLink;

    @Column(name = "social_accounts_json", nullable = false, columnDefinition = "text")
    private String socialAccountsJson;

    @Column(name = "profile_image_path", length = 1000)
    private String profileImagePath;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected DesignerProfileEntity() {}

    public DesignerProfileEntity(UUID userId, String applicationId, String displayName, String title, String phone,
            String address, String city, String experience, String skillsJson, String specializationsJson,
            BigDecimal startingPrice, String portfolioLink, Instant now) {
        this.userId = userId;
        this.applicationId = applicationId;
        this.displayName = displayName;
        this.title = title;
        this.phone = phone;
        this.address = address;
        this.city = city;
        this.experience = experience;
        this.skillsJson = skillsJson;
        this.specializationsJson = specializationsJson;
        this.startingPrice = startingPrice;
        this.portfolioLink = portfolioLink;
        this.socialAccountsJson = "{}";
        this.active = true;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void update(String displayName, String title, String phone, String address, String city,
            String serviceRadius, String experience, String bio, String skillsJson, String specializationsJson,
            BigDecimal startingPrice, String portfolioLink, String socialAccountsJson, Instant now) {
        this.displayName = displayName;
        this.title = title;
        this.phone = phone;
        this.address = address;
        this.city = city;
        this.serviceRadius = serviceRadius;
        this.experience = experience;
        this.bio = bio;
        this.skillsJson = skillsJson;
        this.specializationsJson = specializationsJson;
        this.startingPrice = startingPrice;
        this.portfolioLink = portfolioLink;
        this.socialAccountsJson = socialAccountsJson;
        this.updatedAt = now;
    }

    public void updateStartingPrice(BigDecimal startingPrice, Instant now) {
        this.startingPrice = startingPrice;
        this.updatedAt = now;
    }

    public void updateProfileImagePath(String profileImagePath, Instant now) {
        this.profileImagePath = profileImagePath;
        this.updatedAt = now;
    }

    public void setActive(boolean active, Instant now) {
        this.active = active;
        this.updatedAt = now;
    }

    public void seedDevelopmentMetadata(String title, String city, String experience, String bio,
            String skillsJson, String specializationsJson, BigDecimal startingPrice,
            String profileImagePath, Instant now) {
        this.title = title;
        this.city = city;
        this.experience = experience;
        this.bio = bio;
        this.skillsJson = skillsJson;
        this.specializationsJson = specializationsJson;
        this.startingPrice = startingPrice;
        this.profileImagePath = profileImagePath;
        this.updatedAt = now;
    }

    public UUID getUserId() { return userId; }
    public String getApplicationId() { return applicationId; }
    public String getDisplayName() { return displayName; }
    public String getTitle() { return title; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public String getServiceRadius() { return serviceRadius; }
    public String getExperience() { return experience; }
    public String getBio() { return bio; }
    public String getSkillsJson() { return skillsJson; }
    public String getSpecializationsJson() { return specializationsJson; }
    public BigDecimal getStartingPrice() { return startingPrice; }
    public String getPortfolioLink() { return portfolioLink; }
    public String getSocialAccountsJson() { return socialAccountsJson; }
    public String getProfileImagePath() { return profileImagePath; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
