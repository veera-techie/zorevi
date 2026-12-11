package com.zorevi.booking.dto;

import java.math.BigDecimal; import java.time.Instant; import java.time.LocalDate; import java.util.List; import java.util.UUID;
import jakarta.validation.constraints.NotBlank; import jakarta.validation.constraints.NotNull; import jakarta.validation.constraints.Size;

public final class BookingDtos {
 private BookingDtos(){}
 public record CreateBookingRequest(@Size(max=36) String designerId,@Size(max=64) String designerCode,@Size(max=36) String serviceId,@Size(max=180) String serviceName,@NotNull LocalDate date,@NotBlank @Size(max=32) String time,@Size(max=160) String occasion,@NotBlank @Size(max=80) String meetingType,@Size(max=80) String hubKey,@Size(max=500) String meetingLocation,@Size(max=1000) String meetingAddress,@Size(max=300) String meetingPoint,@Size(max=120) String shoppingBudget,@Size(max=2000) String notes){}
 public record DeclineRequest(@NotBlank @Size(max=500) String reason){}
 public record ProposeSlotRequest(@NotNull LocalDate date,@NotBlank @Size(max=32) String time,@Size(max=1000) String note){}
 public record CancelRequest(@Size(max=500) String reason,@Size(max=16) String refundMethod){
   public CancelRequest(String reason){this(reason,null);}
 }
 public record BookingResponse(UUID recordId,String id,UUID customerId,UUID designerId,String designerCode,String customerName,String customerEmail,String designerName,String service,String occasion,List<String> services,String date,String time,String startTime,String endTime,String proposedDate,String proposedTime,int duration,int durationMinutes,BigDecimal designerFee,BigDecimal advanceAmount,BigDecimal remainingAmount,BigDecimal paidAdvanceAmount,BigDecimal paidBalanceAmount,BigDecimal totalPaid,String meetingType,String meetingLocation,String meetingAddress,String meetingPoint,String hubKey,String shoppingBudget,String notes,String status,String paymentStatus,String declineReason,String designerNote,boolean slotReserved,Instant createdAt,Instant updatedAt){}
 public record HistoryResponse(UUID id,UUID actorId,String actorRole,String action,String previousStatus,String newStatus,String reason,String previousDate,String previousStartTime,String previousEndTime,String proposedDate,String proposedStartTime,String proposedEndTime,Instant createdAt){}
 public record SlotResponse(String startTime,String endTime,int durationMinutes){}
}
