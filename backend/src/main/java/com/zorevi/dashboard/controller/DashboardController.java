package com.zorevi.dashboard.controller;

import com.zorevi.dashboard.dto.DashboardDtos.*;
import com.zorevi.dashboard.service.DashboardService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class DashboardController {
 private final DashboardService dashboard;
 public DashboardController(DashboardService dashboard){this.dashboard=dashboard;}

 @GetMapping("/dashboard/preferences") public PreferencesResponse preferences(Authentication a){return dashboard.getPreferences(user(a));}
 @PutMapping("/dashboard/preferences") public PreferencesResponse savePreferences(Authentication a,@RequestBody Map<String,Object> preferences){return dashboard.savePreferences(user(a),preferences);}
 @GetMapping("/dashboard/notifications") public List<NotificationResponse> notifications(Authentication a){return dashboard.listNotifications(user(a));}
 @PatchMapping("/dashboard/notifications/{id}/read") public NotificationResponse readNotification(Authentication a,@PathVariable UUID id){return dashboard.markNotificationRead(user(a),id);}
 @PostMapping("/dashboard/notifications/read-all") public void readAll(Authentication a){dashboard.markAllNotificationsRead(user(a));}

 @GetMapping("/customer/wishlist") public List<WishlistResponse> wishlist(Authentication a){return dashboard.listWishlist(user(a));}
 @PostMapping("/customer/wishlist") public WishlistResponse addWishlist(Authentication a,@Valid @RequestBody WishlistRequest body){return dashboard.addWishlist(user(a),body);}
 @DeleteMapping("/customer/wishlist/{type}/{itemId}") public void removeWishlist(Authentication a,@PathVariable String type,@PathVariable String itemId){dashboard.removeWishlist(user(a),type,itemId);}
 @GetMapping("/customer/reviews") public List<ReviewResponse> customerReviews(Authentication a){return dashboard.customerReviews(user(a));}
 @PostMapping("/customer/reviews") public ReviewResponse addReview(Authentication a,@Valid @RequestBody ReviewRequest body){return dashboard.addReview(user(a),body);}
 @GetMapping("/customer/website-reviews") public List<WebsiteReviewResponse> customerWebsiteReviews(Authentication a){return dashboard.customerWebsiteReviews(user(a));}
 @PostMapping("/customer/website-reviews") public WebsiteReviewResponse addWebsiteReview(Authentication a,@Valid @RequestBody WebsiteReviewRequest body){return dashboard.addWebsiteReview(user(a),body);}
 @GetMapping("/public/website-reviews") public List<WebsiteReviewResponse> publicWebsiteReviews(){return dashboard.publicWebsiteReviews();}
 @GetMapping("/customer/support-tickets") public List<SupportTicketResponse> customerTickets(Authentication a){return dashboard.customerTickets(user(a));}
 @PostMapping("/customer/support-tickets") public SupportTicketResponse createTicket(Authentication a,@Valid @RequestBody SupportTicketRequest body){return dashboard.createTicket(user(a),body);}
 @GetMapping({"/personal-stylist/reviews", "/designer/reviews"}) public List<ReviewResponse> designerReviews(Authentication a){return dashboard.designerReviews(user(a));}
 @PostMapping({"/personal-stylist/reviews/{id}/response", "/designer/reviews/{id}/response"}) public ReviewResponse respond(Authentication a,@PathVariable UUID id,@RequestBody Map<String,String> body){return dashboard.respondToReview(user(a),id,body.get("response"));}

 @GetMapping("/admin/dashboard/overview") public AdminOverview adminOverview(Authentication a){return dashboard.adminOverview(user(a));}
 @GetMapping("/admin/dashboard/recent-bookings") public List<com.zorevi.booking.dto.BookingDtos.BookingResponse> adminRecentBookings(Authentication a){return dashboard.adminRecentBookings(user(a));}
 @GetMapping("/admin/dashboard/operations") public AdminOperationPage adminOperations(Authentication a,@RequestParam String type,@RequestParam(required=false) String search,@RequestParam(required=false) String status,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="25") int size){return dashboard.adminOperations(user(a),type,search,status,page,size);}
 @GetMapping("/admin/dashboard/reviews") public List<ReviewResponse> adminReviews(Authentication a){return dashboard.adminReviews(user(a));}
 @PatchMapping("/admin/dashboard/reviews/{id}") public ReviewResponse moderate(Authentication a,@PathVariable UUID id,@RequestBody Map<String,String> body){return dashboard.moderateReview(user(a),id,body.get("status"));}
 @GetMapping("/admin/dashboard/website-reviews") public List<WebsiteReviewResponse> adminWebsiteReviews(Authentication a){return dashboard.adminWebsiteReviews(user(a));}
 @PatchMapping("/admin/dashboard/website-reviews/{id}") public WebsiteReviewResponse moderateWebsiteReview(Authentication a,@PathVariable UUID id,@RequestBody Map<String,String> body){return dashboard.moderateWebsiteReview(user(a),id,body.get("status"));}
 @GetMapping("/admin/dashboard/support-tickets") public List<SupportTicketResponse> adminTickets(Authentication a){return dashboard.adminTickets(user(a));}
 @PatchMapping("/admin/dashboard/support-tickets/{id}") public SupportTicketResponse updateTicket(Authentication a,@PathVariable UUID id,@RequestBody Map<String,String> body){return dashboard.updateTicket(user(a),id,body.get("status"),body.get("adminNote"));}

 private UserEntity user(Authentication a){if(a==null||!(a.getPrincipal() instanceof UserEntity u))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in to access dashboard data.");return u;}
}
