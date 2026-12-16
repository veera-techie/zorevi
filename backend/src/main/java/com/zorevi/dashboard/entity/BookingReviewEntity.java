package com.zorevi.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="booking_reviews")
public class BookingReviewEntity {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @Column(name="booking_id",nullable=false,unique=true) private UUID bookingId;
    @Column(name="customer_id",nullable=false) private UUID customerId;
    @Column(name="personal_stylist_id",nullable=false) private UUID designerId;
    @Column(nullable=false) private short rating;
    @Column(nullable=false,columnDefinition="text") private String comment;
    @Column(name="personal_stylist_response",columnDefinition="text") private String designerResponse;
    @Column(name="moderation_status",nullable=false,length=20) private String moderationStatus="PUBLISHED";
    @Column(name="created_at",nullable=false) private Instant createdAt;
    @Column(name="updated_at",nullable=false) private Instant updatedAt;
    protected BookingReviewEntity() {}
    public BookingReviewEntity(UUID bookingId,UUID customerId,UUID designerId,int rating,String comment){this.bookingId=bookingId;this.customerId=customerId;this.designerId=designerId;this.rating=(short)rating;this.comment=comment;this.createdAt=Instant.now();this.updatedAt=this.createdAt;}
    public void respond(String response){this.designerResponse=response;this.updatedAt=Instant.now();}
    public void moderate(String status){this.moderationStatus=status;this.updatedAt=Instant.now();}
    public UUID getId(){return id;} public UUID getBookingId(){return bookingId;} public UUID getCustomerId(){return customerId;} public UUID getDesignerId(){return designerId;} public short getRating(){return rating;} public String getComment(){return comment;} public String getDesignerResponse(){return designerResponse;} public String getModerationStatus(){return moderationStatus;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
