package com.zorevi.booking.entity;
import java.time.Instant; import java.time.LocalDate; import java.time.LocalTime; import java.util.UUID;
import jakarta.persistence.Column; import jakarta.persistence.Entity; import jakarta.persistence.GeneratedValue; import jakarta.persistence.GenerationType; import jakarta.persistence.Id; import jakarta.persistence.Table;
@Entity @Table(name="personal_stylist_availability_exceptions")
public class DesignerAvailabilityExceptionEntity {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(name="personal_stylist_id",nullable=false) private UUID designerId;
 @Column(name="exception_date",nullable=false) private LocalDate exceptionDate;
 @Column(nullable=false) private boolean unavailable;
 @Column(name="start_time") private LocalTime startTime;
 @Column(name="end_time") private LocalTime endTime;
 @Column(name="break_start") private LocalTime breakStart;
 @Column(name="break_end") private LocalTime breakEnd;
 @Column(length=500) private String note;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 protected DesignerAvailabilityExceptionEntity(){}
 public DesignerAvailabilityExceptionEntity(UUID designerId,LocalDate date,boolean unavailable,LocalTime start,LocalTime end,LocalTime breakStart,LocalTime breakEnd,String note){this.designerId=designerId;this.exceptionDate=date;this.createdAt=Instant.now();this.update(unavailable,start,end,breakStart,breakEnd,note);}
 public void update(boolean unavailable,LocalTime start,LocalTime end,LocalTime breakStart,LocalTime breakEnd,String note){this.unavailable=unavailable;this.startTime=start;this.endTime=end;this.breakStart=breakStart;this.breakEnd=breakEnd;this.note=note;this.updatedAt=Instant.now();}
 public UUID getId(){return id;} public UUID getDesignerId(){return designerId;} public LocalDate getExceptionDate(){return exceptionDate;} public boolean isUnavailable(){return unavailable;} public LocalTime getStartTime(){return startTime;} public LocalTime getEndTime(){return endTime;} public LocalTime getBreakStart(){return breakStart;} public LocalTime getBreakEnd(){return breakEnd;} public String getNote(){return note;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
