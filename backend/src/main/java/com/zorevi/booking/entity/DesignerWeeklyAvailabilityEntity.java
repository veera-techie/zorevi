package com.zorevi.booking.entity;
import java.time.Instant; import java.time.LocalTime; import java.util.UUID;
import jakarta.persistence.Column; import jakarta.persistence.Entity; import jakarta.persistence.Id; import jakarta.persistence.IdClass; import jakarta.persistence.Table;
@Entity @Table(name="personal_stylist_weekly_availability") @IdClass(DesignerWeeklyAvailabilityId.class)
public class DesignerWeeklyAvailabilityEntity {
 @Id @Column(name="personal_stylist_id",nullable=false) private UUID designerId;
 @Id @Column(name="day_of_week",nullable=false) private short dayOfWeek;
 @Column(nullable=false) private boolean enabled;
 @Column(name="start_time") private LocalTime startTime;
 @Column(name="end_time") private LocalTime endTime;
 @Column(name="break_start") private LocalTime breakStart;
 @Column(name="break_end") private LocalTime breakEnd;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 protected DesignerWeeklyAvailabilityEntity(){}
 public DesignerWeeklyAvailabilityEntity(UUID designerId,short dayOfWeek,boolean enabled,LocalTime startTime,LocalTime endTime,LocalTime breakStart,LocalTime breakEnd){this.designerId=designerId;this.dayOfWeek=dayOfWeek;this.update(enabled,startTime,endTime,breakStart,breakEnd);}
 public void update(boolean enabled,LocalTime startTime,LocalTime endTime,LocalTime breakStart,LocalTime breakEnd){this.enabled=enabled;this.startTime=startTime;this.endTime=endTime;this.breakStart=breakStart;this.breakEnd=breakEnd;this.updatedAt=Instant.now();}
 public UUID getDesignerId(){return designerId;} public short getDayOfWeek(){return dayOfWeek;} public boolean isEnabled(){return enabled;} public LocalTime getStartTime(){return startTime;} public LocalTime getEndTime(){return endTime;} public LocalTime getBreakStart(){return breakStart;} public LocalTime getBreakEnd(){return breakEnd;} public Instant getUpdatedAt(){return updatedAt;}
}
