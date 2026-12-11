package com.zorevi.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="support_tickets")
public class SupportTicketEntity {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(name="user_id",nullable=false) private UUID userId;
 @Column(name="booking_id") private UUID bookingId;
 @Column(name="booking_reference",length=64) private String bookingReference;
 @Column(nullable=false,length=180) private String subject;
 @Column(nullable=false,length=80) private String category;
 @Column(nullable=false,columnDefinition="text") private String description;
 @Column(nullable=false,length=20) private String priority="NORMAL";
 @Column(nullable=false,length=24) private String status="OPEN";
 @Column(name="admin_note",columnDefinition="text") private String adminNote;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 protected SupportTicketEntity(){}
 public SupportTicketEntity(UUID userId,UUID bookingId,String bookingReference,String category,String description){this.userId=userId;this.bookingId=bookingId;this.bookingReference=bookingReference;this.category=category;this.subject=category;this.description=description;this.createdAt=Instant.now();this.updatedAt=this.createdAt;}
 public void update(String status,String note){this.status=status;this.adminNote=note;this.updatedAt=Instant.now();}
 public UUID getId(){return id;} public UUID getUserId(){return userId;} public UUID getBookingId(){return bookingId;} public String getBookingReference(){return bookingReference;} public String getSubject(){return subject;} public String getCategory(){return category;} public String getDescription(){return description;} public String getPriority(){return priority;} public String getStatus(){return status;} public String getAdminNote(){return adminNote;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
