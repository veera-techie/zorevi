package com.zorevi.partner.entity;

import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "partner_offers")
public class PartnerOfferEntity {
    @Id
    @Column(nullable = false, length = 80)
    private String id;

    @Column(name = "partner_name", nullable = false, length = 180)
    private String partnerName;

    @Column(name = "partner_type", nullable = false, length = 40)
    private String partnerType;

    @Column(name = "hub_id", length = 80)
    private String hubId;

    @Column(nullable = false, length = 160)
    private String city;

    @Column(name = "brand_logo_text", nullable = false, length = 80)
    private String brandLogoText;

    @Column(name = "image_path", length = 1000)
    private String imagePath;

    @Column(name = "stylist_available", nullable = false)
    private boolean stylistAvailable;

    @Column(name = "stylist_timings", length = 160)
    private String stylistTimings;

    @Column(name = "offer_headline", nullable = false, length = 240)
    private String offerHeadline;

    @Column(name = "offer_description", length = 2000)
    private String offerDescription;

    @Column(name = "coupon_code", length = 64)
    private String couponCode;

    @Column(name = "discount_label", length = 120)
    private String discountLabel;

    @Column(name = "free_stylist_session", nullable = false)
    private boolean freeStylistSession;

    @Column(name = "applicable_brands_json", nullable = false, columnDefinition = "text")
    private String applicableBrandsJson;

    @Column(name = "valid_from", nullable = false)
    private LocalDate validFrom;

    @Column(name = "valid_until", nullable = false)
    private LocalDate validUntil;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PartnerOfferEntity() {}

    public PartnerOfferEntity(
            String id,
            String partnerName,
            String partnerType,
            String hubId,
            String city,
            String brandLogoText,
            String imagePath,
            boolean stylistAvailable,
            String stylistTimings,
            String offerHeadline,
            String offerDescription,
            String couponCode,
            String discountLabel,
            boolean freeStylistSession,
            String applicableBrandsJson,
            LocalDate validFrom,
            LocalDate validUntil,
            boolean active,
            Instant now) {
        this.id = id;
        this.partnerName = partnerName;
        this.partnerType = partnerType;
        this.hubId = hubId;
        this.city = city;
        this.brandLogoText = brandLogoText;
        this.imagePath = imagePath;
        this.stylistAvailable = stylistAvailable;
        this.stylistTimings = stylistTimings;
        this.offerHeadline = offerHeadline;
        this.offerDescription = offerDescription;
        this.couponCode = couponCode;
        this.discountLabel = discountLabel;
        this.freeStylistSession = freeStylistSession;
        this.applicableBrandsJson = applicableBrandsJson;
        this.validFrom = validFrom;
        this.validUntil = validUntil;
        this.active = active;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void update(
            String partnerName,
            String partnerType,
            String hubId,
            String city,
            String brandLogoText,
            String imagePath,
            boolean stylistAvailable,
            String stylistTimings,
            String offerHeadline,
            String offerDescription,
            String couponCode,
            String discountLabel,
            boolean freeStylistSession,
            String applicableBrandsJson,
            LocalDate validFrom,
            LocalDate validUntil,
            boolean active,
            Instant now) {
        this.partnerName = partnerName;
        this.partnerType = partnerType;
        this.hubId = hubId;
        this.city = city;
        this.brandLogoText = brandLogoText;
        this.imagePath = imagePath;
        this.stylistAvailable = stylistAvailable;
        this.stylistTimings = stylistTimings;
        this.offerHeadline = offerHeadline;
        this.offerDescription = offerDescription;
        this.couponCode = couponCode;
        this.discountLabel = discountLabel;
        this.freeStylistSession = freeStylistSession;
        this.applicableBrandsJson = applicableBrandsJson;
        this.validFrom = validFrom;
        this.validUntil = validUntil;
        this.active = active;
        this.updatedAt = now;
    }

    public String getId() { return id; }
    public String getPartnerName() { return partnerName; }
    public String getPartnerType() { return partnerType; }
    public String getHubId() { return hubId; }
    public String getCity() { return city; }
    public String getBrandLogoText() { return brandLogoText; }
    public String getImagePath() { return imagePath; }
    public boolean isStylistAvailable() { return stylistAvailable; }
    public String getStylistTimings() { return stylistTimings; }
    public String getOfferHeadline() { return offerHeadline; }
    public String getOfferDescription() { return offerDescription; }
    public String getCouponCode() { return couponCode; }
    public String getDiscountLabel() { return discountLabel; }
    public boolean isFreeStylistSession() { return freeStylistSession; }
    public String getApplicableBrandsJson() { return applicableBrandsJson; }
    public LocalDate getValidFrom() { return validFrom; }
    public LocalDate getValidUntil() { return validUntil; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
