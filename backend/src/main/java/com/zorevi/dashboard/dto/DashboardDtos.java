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
 public record ReviewResponse(UUID id,String bookingReference,String customerName,String designerName,int rating,String comment,String designerResponse,String status,Instant createdAt){}
 public record WebsiteReviewRequest(@NotBlank String bookingReference,@Min(1) @Max(5) int rating,@NotBlank String comment){}
 public record WebsiteReviewResponse(UUID id,String bookingReference,String customerName,int rating,String comment,String status,Instant createdAt){}
 public record NotificationResponse(UUID id,String type,String title,String message,String link,String bookingReference,boolean read,Instant createdAt){}
 public record PreferencesResponse(Map<String,Object> preferences,Instant updatedAt){}
 public record AdminOverview(long customers,long designers,long pendingApplications,long bookings,long pendingBookings,long totalReviews,long hiddenReviews,long unreadNotifications,java.math.BigDecimal verifiedPaymentTotal){}
 public record AdminOperationItem(String id,String bookingReference,String name,String email,String role,String status,String detail,String paymentStatus,java.math.BigDecimal amount,Instant createdAt){}
 public record AdminOperationPage(java.util.List<AdminOperationItem> items,int page,int size,long totalElements,int totalPages){}
 public record SupportTicketRequest(@NotBlank String category,String bookingReference,@NotBlank String description){}
 public record SupportTicketResponse(UUID id,String subject,String category,String description,String bookingReference,String userName,String userRole,String priority,String status,String adminNote,Instant createdAt,Instant updatedAt){}
}
