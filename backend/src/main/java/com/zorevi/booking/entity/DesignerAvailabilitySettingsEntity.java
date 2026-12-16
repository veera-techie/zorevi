package com.zorevi.booking.entity;
import java.time.Instant; import java.util.UUID;
import jakarta.persistence.Column; import jakarta.persistence.Entity; import jakarta.persistence.Id; import jakarta.persistence.Table;
@Entity @Table(name="personal_stylist_availability_settings")
public class DesignerAvailabilitySettingsEntity {
 @Id @Column(name="personal_stylist_id",nullable=false) private UUID designerId;
 @Column(name="vacation_mode",nullable=false) private boolean vacationMode;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 protected DesignerAvailabilitySettingsEntity(){}
 public DesignerAvailabilitySettingsEntity(UUID designerId,boolean vacationMode){this.designerId=designerId;this.vacationMode=vacationMode;this.updatedAt=Instant.now();}
 public void setVacationMode(boolean value){this.vacationMode=value;this.updatedAt=Instant.now();}
 public UUID getDesignerId(){return designerId;} public boolean isVacationMode(){return vacationMode;} public Instant getUpdatedAt(){return updatedAt;}
}
