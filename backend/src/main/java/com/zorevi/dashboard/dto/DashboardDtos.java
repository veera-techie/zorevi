package com.zorevi.dashboard.dto;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
public final class DashboardDtos {
 private DashboardDtos(){}
 public record WishlistRequest(@NotBlank String type,@NotBlank String itemId,Map<String,Object> item){}
 public record WishlistResponse(UUID id,String type,String itemId,Map<String,Object> item,Instant createdAt){}
 public record ReviewRequest(@NotBlank String bookingReference,@Min(1) @Max(5) int rating,@NotBlank String comment){}
 public record ReviewResponse(UUID id,UUID customerId,UUID designerId,String bookingReference,String customerName,String designerName,int rating,String comment,String designerResponse,String status,Instant createdAt){
  public ReviewResponse(UUID id,String bookingReference,String customerName,String designerName,int rating,String comment,String designerResponse,String status,Instant createdAt){
   this(id,null,null,bookingReference,customerName,designerName,rating,comment,designerResponse,status,createdAt);
  }
 }
 public record WebsiteReviewRequest(@NotBlank String bookingReference,@Min(1) @Max(5) int rating,@NotBlank String comment){}
 public record WebsiteReviewResponse(UUID id,UUID customerId,String bookingReference,String customerName,int rating,String comment,String status,Instant createdAt){
  public WebsiteReviewResponse(UUID id,String bookingReference,String customerName,int rating,String comment,String status,Instant createdAt){
   this(id,null,bookingReference,customerName,rating,comment,status,createdAt);
  }
 }
 public record NotificationResponse(UUID id,String type,String title,String message,String link,String bookingReference,boolean read,Instant createdAt){}
 public record PreferencesResponse(Map<String,Object> preferences,Instant updatedAt){}
 public record AdminOverview(long customers,long designers,long pendingApplications,long bookings,long pendingBookings,long totalReviews,long hiddenReviews,long unreadNotifications,java.math.BigDecimal verifiedPaymentTotal){}
 public record AdminOperationItem(
   String id,
   String bookingReference,
   String name,
   String email,
   String role,
   String status,
   String detail,
   String paymentStatus,
   java.math.BigDecimal amount,
   Instant createdAt,
   String phone,
   String city,
   String title,
   String experience,
   java.util.List<String> specializations,
   Double rating,
   Long reviewCount,
   Long totalBookings,
   java.math.BigDecimal totalAmount,
   java.math.BigDecimal startingPrice,
   String avatar,
   Boolean verified,
   Boolean directoryActive,
   String scheduledDate,
   String startTime,
   String counterpartyName,
   String counterpartyPhone,
   String cancellationType,
   String refundStatus
 ){
  public AdminOperationItem(String id,String bookingReference,String name,String email,String role,String status,String detail,String paymentStatus,java.math.BigDecimal amount,Instant createdAt){
   this(id,bookingReference,name,email,role,status,detail,paymentStatus,amount,createdAt,null,null,null,null,java.util.List.of(),null,null,null,null,null,null,null,null,null,null,null,null,null,null);
  }
 }
 public record AdminOperationPage(java.util.List<AdminOperationItem> items,int page,int size,long totalElements,int totalPages){}
 public record SupportTicketRequest(@NotBlank String category,String bookingReference,@NotBlank String description){}
 public record SupportTicketResponse(UUID id,String subject,String category,String description,String bookingReference,String userName,String userRole,String priority,String status,String adminNote,Instant createdAt,Instant updatedAt){}
}
