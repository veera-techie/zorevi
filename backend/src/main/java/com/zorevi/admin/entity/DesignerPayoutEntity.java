package com.zorevi.admin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "personal_stylist_payouts")
public class DesignerPayoutEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(name = "booking_id", nullable = false) private UUID bookingId;
    @Column(name = "booking_reference", nullable = false, length = 64) private String bookingReference;
    @Column(name = "personal_stylist_id", nullable = false) private UUID designerId;
    @Column(name = "gross_amount", nullable = false, precision = 12, scale = 2) private BigDecimal grossAmount;
    @Column(name = "commission_amount", nullable = false, precision = 12, scale = 2) private BigDecimal commissionAmount;
    @Column(name = "net_amount", nullable = false, precision = 12, scale = 2) private BigDecimal netAmount;
    @Column(nullable = false, length = 24) private String status = "REQUESTED";
    @Column(name="payout_method",length=16) private String payoutMethod;
    @Column(name="account_holder_name",length=160) private String accountHolderName;
    @Column(name="upi_id",length=180) private String upiId;
    @Column(name="bank_account_number",length=34) private String bankAccountNumber;
    @Column(name="ifsc_code",length=16) private String ifscCode;
    @Column(name="bank_name",length=160) private String bankName;
    @Column(name = "created_by") private UUID createdBy;
    @Column(name = "decided_by") private UUID decidedBy;
    @Column(name = "decided_at") private Instant decidedAt;
    @Column(name = "provider_reference", length = 180) private String providerReference;
    @Column(name = "paid_by") private UUID paidBy;
    @Column(name = "paid_at") private Instant paidAt;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    protected DesignerPayoutEntity() {}
    public DesignerPayoutEntity(UUID bookingId, String bookingReference, UUID designerId, BigDecimal grossAmount, BigDecimal commissionAmount, UUID createdBy) {
        this.bookingId = bookingId; this.bookingReference = bookingReference; this.designerId = designerId;
        this.grossAmount = grossAmount; this.commissionAmount = commissionAmount; this.netAmount = grossAmount.subtract(commissionAmount);
        this.createdBy = createdBy; this.createdAt = Instant.now(); this.updatedAt = this.createdAt;
    }
    public void decide(UUID actorId, boolean approve) { this.status = approve ? "APPROVED" : "REJECTED"; this.decidedBy = actorId; this.decidedAt = Instant.now(); this.updatedAt = this.decidedAt; }
    public void markPaid(UUID actorId, String providerReference) { this.status = "PAID"; this.paidBy = actorId; this.providerReference = providerReference; this.paidAt = Instant.now(); this.updatedAt = this.paidAt; }
    public void setPayoutDetails(String method,String holder,String upi,String account,String ifsc,String bank){this.payoutMethod=method;this.accountHolderName=holder;this.upiId=upi;this.bankAccountNumber=account;this.ifscCode=ifsc;this.bankName=bank;this.updatedAt=Instant.now();}
    public String getPayoutMethod(){return payoutMethod;} public String getAccountHolderName(){return accountHolderName;} public String getUpiId(){return upiId;} public String getBankAccountNumber(){return bankAccountNumber;} public String getIfscCode(){return ifscCode;} public String getBankName(){return bankName;}
    public UUID getId(){return id;} public UUID getBookingId(){return bookingId;} public String getBookingReference(){return bookingReference;} public UUID getDesignerId(){return designerId;} public BigDecimal getGrossAmount(){return grossAmount;} public BigDecimal getCommissionAmount(){return commissionAmount;} public BigDecimal getNetAmount(){return netAmount;} public String getStatus(){return status;} public UUID getCreatedBy(){return createdBy;} public UUID getDecidedBy(){return decidedBy;} public Instant getDecidedAt(){return decidedAt;} public String getProviderReference(){return providerReference;} public UUID getPaidBy(){return paidBy;} public Instant getPaidAt(){return paidAt;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
