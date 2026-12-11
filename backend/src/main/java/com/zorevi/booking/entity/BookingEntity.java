package com.zorevi.booking.entity;

import java.math.BigDecimal; import java.time.Instant; import java.time.LocalDate; import java.time.LocalTime; import java.util.UUID;
import jakarta.persistence.Column; import jakarta.persistence.Entity; import jakarta.persistence.GeneratedValue; import jakarta.persistence.GenerationType; import jakarta.persistence.Id; import jakarta.persistence.Table;

@Entity @Table(name="bookings")
public class BookingEntity {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(name="booking_reference",nullable=false,unique=true,length=64) private String bookingReference;
 @Column(name="customer_id",nullable=false) private UUID customerId;
 @Column(name="designer_id",nullable=false) private UUID designerId;
 @Column(name="service_id") private UUID serviceId;
 @Column(name="customer_name",nullable=false,length=160) private String customerName;
 @Column(name="customer_email",nullable=false,length=320) private String customerEmail;
 @Column(name="designer_name",nullable=false,length=160) private String designerName;
 @Column(name="designer_code",length=64) private String designerCode;
 @Column(name="service_name",nullable=false,length=180) private String serviceName;
 @Column(length=160) private String occasion;
 @Column(name="scheduled_date",nullable=false) private LocalDate scheduledDate;
 @Column(name="start_time",nullable=false) private LocalTime startTime;
 @Column(name="end_time",nullable=false) private LocalTime endTime;
 @Column(name="duration_minutes",nullable=false) private int durationMinutes;
 @Column(name="agreed_amount",nullable=false,precision=12,scale=2) private BigDecimal agreedAmount;
 @Column(name="advance_amount",nullable=false,precision=12,scale=2) private BigDecimal advanceAmount;
 @Column(name="balance_amount",nullable=false,precision=12,scale=2) private BigDecimal balanceAmount;
 @Column(name="meeting_type",nullable=false,length=80) private String meetingType;
 @Column(name="hub_key",length=80) private String hubKey;
 @Column(name="meeting_location",length=500) private String meetingLocation;
 @Column(name="meeting_address",length=1000) private String meetingAddress;
 @Column(name="meeting_point",length=300) private String meetingPoint;
 @Column(name="shopping_budget",length=120) private String shoppingBudget;
 @Column(length=2000) private String notes;
 @Column(nullable=false,length=32) private String status;
 @Column(name="payment_status",nullable=false,length=32) private String paymentStatus;
 @Column(name="paid_advance_amount",nullable=false,precision=12,scale=2) private BigDecimal paidAdvanceAmount=BigDecimal.ZERO;
 @Column(name="paid_balance_amount",nullable=false,precision=12,scale=2) private BigDecimal paidBalanceAmount=BigDecimal.ZERO;
 @Column(name="slot_reserved",nullable=false) private boolean slotReserved;
 @Column(name="free_reschedule_used",nullable=false) private boolean freeRescheduleUsed;
 @Column(name="cancellation_policy_percent",precision=5,scale=2) private java.math.BigDecimal cancellationPolicyPercent;
 @Column(name="escrow_status",nullable=false,length=24) private String escrowStatus="NONE";
 @Column(name="decline_reason",length=500) private String declineReason;
 @Column(name="designer_note",length=1000) private String designerNote;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 protected BookingEntity(){}
 public BookingEntity(String bookingReference,UUID customerId,UUID designerId,UUID serviceId,String customerName,String customerEmail,String designerName,String designerCode,String serviceName,String occasion,LocalDate date,LocalTime start,LocalTime end,int duration,BigDecimal amount,BigDecimal advance,BigDecimal balance,String meetingType,String hubKey,String meetingLocation,String meetingAddress,String meetingPoint,String shoppingBudget,String notes){this.bookingReference=bookingReference;this.customerId=customerId;this.designerId=designerId;this.serviceId=serviceId;this.customerName=customerName;this.customerEmail=customerEmail;this.designerName=designerName;this.designerCode=designerCode;this.serviceName=serviceName;this.occasion=occasion;this.scheduledDate=date;this.startTime=start;this.endTime=end;this.durationMinutes=duration;this.agreedAmount=amount;this.advanceAmount=advance;this.balanceAmount=balance;this.meetingType=meetingType;this.hubKey=hubKey;this.meetingLocation=meetingLocation;this.meetingAddress=meetingAddress;this.meetingPoint=meetingPoint;this.shoppingBudget=shoppingBudget;this.notes=notes;this.status="PENDING_APPROVAL";this.paymentStatus="UNPAID";this.slotReserved=true;this.createdAt=Instant.now();this.updatedAt=this.createdAt;}
 public void transition(String next,String reason,String note,boolean reserved){this.status=next;this.declineReason=reason;this.designerNote=note;this.slotReserved=reserved;this.updatedAt=Instant.now();}
 public void recordVerifiedPayment(String stage,BigDecimal amount,boolean advanceComplete,boolean balanceComplete){if("ADVANCE".equals(stage)){this.paidAdvanceAmount=this.paidAdvanceAmount.add(amount);if(advanceComplete){this.paymentStatus="ADVANCE_PAID";this.status="CONFIRMED";}}else if("BALANCE".equals(stage)){this.paidBalanceAmount=this.paidBalanceAmount.add(amount);if(balanceComplete)this.paymentStatus="PAID";}this.updatedAt=Instant.now();}
 public void recordPaymentRequiringRefund(String stage,BigDecimal amount){if("ADVANCE".equals(stage))this.paidAdvanceAmount=this.paidAdvanceAmount.add(amount);else this.paidBalanceAmount=this.paidBalanceAmount.add(amount);this.paymentStatus="REFUND_DUE";this.updatedAt=Instant.now();}
 public void markRefundDue(){this.paymentStatus="REFUND_DUE";this.updatedAt=Instant.now();}
 public void recordCancellationPolicy(java.math.BigDecimal percent){this.cancellationPolicyPercent=percent;this.updatedAt=Instant.now();}
 public boolean isFreeRescheduleUsed(){return freeRescheduleUsed;}
 public void markFreeRescheduleUsed(){this.freeRescheduleUsed=true;this.updatedAt=Instant.now();}
 public void setEscrowStatus(String status){this.escrowStatus=status==null?"NONE":status;this.updatedAt=Instant.now();}
 public String getEscrowStatus(){return escrowStatus;}
 public void markRefundCompleted(boolean fullyRefunded){this.paymentStatus=fullyRefunded?"REFUNDED":"PARTIALLY_REFUNDED";this.updatedAt=Instant.now();}
 public void propose(LocalDate date,LocalTime start,LocalTime end,String note){this.scheduledDate=date;this.startTime=start;this.endTime=end;this.durationMinutes=(int)java.time.Duration.between(start,end).toMinutes();this.status="ALTERNATIVE_PROPOSED";this.designerNote=note;this.slotReserved=true;this.updatedAt=Instant.now();}
 public UUID getId(){return id;} public String getBookingReference(){return bookingReference;} public UUID getCustomerId(){return customerId;} public UUID getDesignerId(){return designerId;} public UUID getServiceId(){return serviceId;} public String getCustomerName(){return customerName;} public String getCustomerEmail(){return customerEmail;} public String getDesignerName(){return designerName;} public String getDesignerCode(){return designerCode;} public String getServiceName(){return serviceName;} public String getOccasion(){return occasion;} public LocalDate getScheduledDate(){return scheduledDate;} public LocalTime getStartTime(){return startTime;} public LocalTime getEndTime(){return endTime;} public int getDurationMinutes(){return durationMinutes;} public BigDecimal getAgreedAmount(){return agreedAmount;} public BigDecimal getAdvanceAmount(){return advanceAmount;} public BigDecimal getBalanceAmount(){return balanceAmount;} public BigDecimal getPaidAdvanceAmount(){return paidAdvanceAmount==null?BigDecimal.ZERO:paidAdvanceAmount;} public BigDecimal getPaidBalanceAmount(){return paidBalanceAmount==null?BigDecimal.ZERO:paidBalanceAmount;} public String getMeetingType(){return meetingType;} public String getHubKey(){return hubKey;} public String getMeetingLocation(){return meetingLocation;} public String getMeetingAddress(){return meetingAddress;} public String getMeetingPoint(){return meetingPoint;} public String getShoppingBudget(){return shoppingBudget;} public String getNotes(){return notes;} public String getStatus(){return status;} public String getPaymentStatus(){return paymentStatus;} public boolean isSlotReserved(){return slotReserved;} public String getDeclineReason(){return declineReason;} public String getDesignerNote(){return designerNote;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
