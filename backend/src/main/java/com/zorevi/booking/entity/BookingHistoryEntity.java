package com.zorevi.booking.entity;
import java.time.Instant; import java.time.LocalDate; import java.time.LocalTime; import java.util.UUID;
import jakarta.persistence.Column; import jakarta.persistence.Entity; import jakarta.persistence.GeneratedValue; import jakarta.persistence.GenerationType; import jakarta.persistence.Id; import jakarta.persistence.Table;
@Entity @Table(name="booking_history")
public class BookingHistoryEntity {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(name="booking_id",nullable=false) private UUID bookingId;
 @Column(name="actor_id") private UUID actorId;
 @Column(name="actor_role",nullable=false,length=24) private String actorRole;
 @Column(nullable=false,length=40) private String action;
 @Column(name="previous_status",length=32) private String previousStatus;
 @Column(name="new_status",nullable=false,length=32) private String newStatus;
 @Column(length=1000) private String reason;
 @Column(name="previous_date") private LocalDate previousDate;
 @Column(name="previous_start_time") private LocalTime previousStartTime;
 @Column(name="previous_end_time") private LocalTime previousEndTime;
 @Column(name="proposed_date") private LocalDate proposedDate;
 @Column(name="proposed_start_time") private LocalTime proposedStartTime;
 @Column(name="proposed_end_time") private LocalTime proposedEndTime;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 protected BookingHistoryEntity(){}
 public BookingHistoryEntity(UUID bookingId,UUID actorId,String actorRole,String action,String previousStatus,String newStatus,String reason,LocalDate previousDate,LocalTime previousStart,LocalTime previousEnd,LocalDate proposedDate,LocalTime proposedStart,LocalTime proposedEnd){this.bookingId=bookingId;this.actorId=actorId;this.actorRole=actorRole;this.action=action;this.previousStatus=previousStatus;this.newStatus=newStatus;this.reason=reason;this.previousDate=previousDate;this.previousStartTime=previousStart;this.previousEndTime=previousEnd;this.proposedDate=proposedDate;this.proposedStartTime=proposedStart;this.proposedEndTime=proposedEnd;this.createdAt=Instant.now();}
 public UUID getId(){return id;} public UUID getBookingId(){return bookingId;} public UUID getActorId(){return actorId;} public String getActorRole(){return actorRole;} public String getAction(){return action;} public String getPreviousStatus(){return previousStatus;} public String getNewStatus(){return newStatus;} public String getReason(){return reason;} public LocalDate getPreviousDate(){return previousDate;} public LocalTime getPreviousStartTime(){return previousStartTime;} public LocalTime getPreviousEndTime(){return previousEndTime;} public LocalDate getProposedDate(){return proposedDate;} public LocalTime getProposedStartTime(){return proposedStartTime;} public LocalTime getProposedEndTime(){return proposedEndTime;} public Instant getCreatedAt(){return createdAt;}
}
