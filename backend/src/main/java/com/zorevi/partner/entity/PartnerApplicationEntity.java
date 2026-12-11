package com.zorevi.partner.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "partner_applications")
public class PartnerApplicationEntity {
    @Id
    @Column(name = "application_id", nullable = false, length = 64, updatable = false)
    private String applicationId;

    @Column(name = "business_type", nullable = false, length = 40)
    private String businessType;

    @Column(name = "business_name", nullable = false, length = 200)
    private String businessName;

    @Column(name = "contact_person", nullable = false, length = 160)
    private String contactPerson;

    @Column(name = "business_email", nullable = false, length = 320)
    private String businessEmail;

    @Column(name = "mobile_number", nullable = false, length = 40)
    private String mobileNumber;

    @Column(nullable = false, length = 160)
    private String city;

    @Column(name = "business_address", nullable = false, length = 1000)
    private String businessAddress;

    @Column(name = "website_url", length = 500)
    private String websiteUrl;

    @Column(name = "social_handle", length = 500)
    private String socialHandle;

    @Column(nullable = false, length = 3000)
    private String requirements;

    @Column(name = "proposed_offer_summary", length = 1000)
    private String proposedOfferSummary;

    @Column(name = "stylist_timings", length = 160)
    private String stylistTimings;

    @Column(name = "attachments_json", nullable = false, columnDefinition = "text")
    private String attachmentsJson;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(name = "review_note", length = 1000)
    private String reviewNote;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PartnerApplicationEntity() {}

    public PartnerApplicationEntity(
            String applicationId,
            String businessType,
            String businessName,
            String contactPerson,
            String businessEmail,
            String mobileNumber,
            String city,
            String businessAddress,
            String websiteUrl,
            String socialHandle,
            String requirements,
            String proposedOfferSummary,
            String stylistTimings,
            String attachmentsJson,
            String status,
            Instant now) {
        this.applicationId = applicationId;
        this.businessType = businessType;
        this.businessName = businessName;
        this.contactPerson = contactPerson;
        this.businessEmail = businessEmail;
        this.mobileNumber = mobileNumber;
        this.city = city;
        this.businessAddress = businessAddress;
        this.websiteUrl = websiteUrl;
        this.socialHandle = socialHandle;
        this.requirements = requirements;
        this.proposedOfferSummary = proposedOfferSummary;
        this.stylistTimings = stylistTimings;
        this.attachmentsJson = attachmentsJson;
        this.status = status;
        this.submittedAt = now;
        this.updatedAt = now;
    }

    public void review(String status, String reviewNote, UUID reviewedBy, Instant now) {
        this.status = status;
        this.reviewNote = reviewNote;
        this.reviewedBy = reviewedBy;
        this.reviewedAt = now;
        this.updatedAt = now;
    }

    public String getApplicationId() { return applicationId; }
    public String getBusinessType() { return businessType; }
    public String getBusinessName() { return businessName; }
    public String getContactPerson() { return contactPerson; }
    public String getBusinessEmail() { return businessEmail; }
    public String getMobileNumber() { return mobileNumber; }
    public String getCity() { return city; }
    public String getBusinessAddress() { return businessAddress; }
    public String getWebsiteUrl() { return websiteUrl; }
    public String getSocialHandle() { return socialHandle; }
    public String getRequirements() { return requirements; }
    public String getProposedOfferSummary() { return proposedOfferSummary; }
    public String getStylistTimings() { return stylistTimings; }
    public String getAttachmentsJson() { return attachmentsJson; }
    public String getStatus() { return status; }
    public String getReviewNote() { return reviewNote; }
    public UUID getReviewedBy() { return reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }
    public Instant getSubmittedAt() { return submittedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
