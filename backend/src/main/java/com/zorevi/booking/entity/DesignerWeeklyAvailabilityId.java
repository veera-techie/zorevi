package com.zorevi.booking.entity;
import java.io.Serializable; import java.util.Objects; import java.util.UUID;
public class DesignerWeeklyAvailabilityId implements Serializable {
 private UUID designerId; private short dayOfWeek;
 public DesignerWeeklyAvailabilityId(){}
 public DesignerWeeklyAvailabilityId(UUID designerId,short dayOfWeek){this.designerId=designerId;this.dayOfWeek=dayOfWeek;}
 @Override public boolean equals(Object other){return other instanceof DesignerWeeklyAvailabilityId id&&Objects.equals(designerId,id.designerId)&&dayOfWeek==id.dayOfWeek;}
 @Override public int hashCode(){return Objects.hash(designerId,dayOfWeek);}
}
