package com.zorevi.dashboard.service;

import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.booking.service.BookingService;
import com.zorevi.booking.dto.BookingDtos.BookingResponse;
import com.zorevi.dashboard.dto.DashboardDtos.*;
import com.zorevi.dashboard.entity.*;
import com.zorevi.dashboard.repository.*;
import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class DashboardService {
 private final DashboardPreferenceRepository preferences;
 private final WishlistItemRepository wishlist;
 private final BookingReviewRepository reviews;
 private final WebsiteReviewRepository websiteReviews;
 private final UserNotificationRepository notifications;
 private final BookingRepository bookings;
 private final UserRepository users;
 private final DesignerApplicationRepository applications;
 private final BookingService bookingService;
 private final BookingPaymentAttemptRepository paymentAttempts;
 private final SupportTicketRepository tickets;
 private final ObjectMapper json;
 private final AdminActionAuditService audit;
 public DashboardService(DashboardPreferenceRepository preferences,WishlistItemRepository wishlist,BookingReviewRepository reviews,
   WebsiteReviewRepository websiteReviews,UserNotificationRepository notifications,BookingRepository bookings,UserRepository users,
   DesignerApplicationRepository applications,BookingService bookingService,BookingPaymentAttemptRepository paymentAttempts,
   SupportTicketRepository tickets,ObjectMapper json,AdminActionAuditService audit){this.preferences=preferences;this.wishlist=wishlist;
  this.reviews=reviews;this.websiteReviews=websiteReviews;this.notifications=notifications;this.bookings=bookings;this.users=users;
  this.applications=applications;this.bookingService=bookingService;this.paymentAttempts=paymentAttempts;this.tickets=tickets;
  this.json=json;this.audit=audit;}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public PreferencesResponse getPreferences(UserEntity user){requireSignedIn(user);return preferences.findById(user.getId()).map(p->new PreferencesResponse(readMap(p.getPreferencesJson()),p.getUpdatedAt())).orElse(new PreferencesResponse(Map.of(),null));}
 @Transactional(transactionManager="transactionManager")
 public PreferencesResponse savePreferences(UserEntity user,Map<String,Object> values){requireSignedIn(user);String body=write(values==null?Map.of():values);if(body.length()>20000)bad("Settings payload is too large.");DashboardPreferenceEntity p=preferences.findById(user.getId()).orElseGet(()->new DashboardPreferenceEntity(user.getId(),"{}"));p.update(body);preferences.save(p);return new PreferencesResponse(readMap(body),p.getUpdatedAt());}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WishlistResponse> listWishlist(UserEntity user){requireRole(user,UserRole.CUSTOMER);return wishlist.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::wishlistResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public WishlistResponse addWishlist(UserEntity user,WishlistRequest request){requireRole(user,UserRole.CUSTOMER);if(request==null)bad("Wishlist data is required.");String type=clean(request.type()).toUpperCase(Locale.ROOT);String id=clean(request.itemId());if(id==null||id.length()>120)bad("A valid item id is required.");
  if(!List.of("DESIGNER","MALL").contains(type))bad("Wishlist type must be DESIGNER or MALL.");
  String snapshot=write(request.item()==null?Map.of():request.item());if(snapshot.length()>10000)bad("Wishlist item details are too large.");
  WishlistItemEntity item=wishlist.findByCustomerIdAndItemTypeAndItemId(user.getId(),type,id).orElseGet(()->wishlist.save(new WishlistItemEntity(user.getId(),type,id,snapshot)));return wishlistResponse(item);
 }
 @Transactional(transactionManager="transactionManager")
 public void removeWishlist(UserEntity user,String type,String id){requireRole(user,UserRole.CUSTOMER);String kind=clean(type),itemId=clean(id);if(kind==null||itemId==null)throw notFound();WishlistItemEntity item=wishlist.findByCustomerIdAndItemTypeAndItemId(user.getId(),kind.toUpperCase(Locale.ROOT),itemId).orElseThrow(this::notFound);wishlist.delete(item);}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<ReviewResponse> customerReviews(UserEntity user){requireRole(user,UserRole.CUSTOMER);return reviews.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::reviewResponse).toList();}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<ReviewResponse> designerReviews(UserEntity user){requireRole(user,UserRole.DESIGNER);return reviews.findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(user.getId(),"PUBLISHED").stream().map(this::reviewResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public ReviewResponse addReview(UserEntity user,ReviewRequest request){requireRole(user,UserRole.CUSTOMER);if(request.rating()<1||request.rating()>5)bad("Rating must be between 1 and 5.");String comment=clean(request.comment());if(comment==null||comment.length()>4000)bad("Review text must contain 1 to 4000 characters.");BookingEntity booking=bookings.findByBookingReferenceAndCustomerId(request.bookingReference(),user.getId()).orElseThrow(this::notFound);requirePaidCompletedBooking(booking);if(reviews.findByBookingId(booking.getId()).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"This booking already has a designer review.");return reviewResponse(reviews.save(new BookingReviewEntity(booking.getId(),user.getId(),booking.getDesignerId(),request.rating(),comment)));}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WebsiteReviewResponse> customerWebsiteReviews(UserEntity user){requireRole(user,UserRole.CUSTOMER);return websiteReviews.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::websiteReviewResponse).toList();}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WebsiteReviewResponse> publicWebsiteReviews(){return websiteReviews.findAllByModerationStatusOrderByCreatedAtDesc("PUBLISHED").stream().map(this::websiteReviewResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public WebsiteReviewResponse addWebsiteReview(UserEntity user,WebsiteReviewRequest request){requireRole(user,UserRole.CUSTOMER);if(request.rating()<1||request.rating()>5)bad("Rating must be between 1 and 5.");String comment=clean(request.comment());if(comment==null||comment.length()>4000)bad("Review text must contain 1 to 4000 characters.");BookingEntity booking=bookings.findByBookingReferenceAndCustomerId(request.bookingReference(),user.getId()).orElseThrow(this::notFound);requirePaidCompletedBooking(booking);if(websiteReviews.findByBookingId(booking.getId()).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"This booking already has a website review.");return websiteReviewResponse(websiteReviews.save(new WebsiteReviewEntity(booking.getId(),user.getId(),request.rating(),comment)));}
 @Transactional(transactionManager="transactionManager")
 public ReviewResponse respondToReview(UserEntity user,UUID reviewId,String response){requireRole(user,UserRole.DESIGNER);String text=clean(response);if(text==null||text.length()>2000)bad("Response must contain 1 to 2000 characters.");BookingReviewEntity review=reviews.findByIdAndDesignerId(reviewId,user.getId()).orElseThrow(this::notFound);review.respond(text);return reviewResponse(reviews.save(review));}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<ReviewResponse> adminReviews(UserEntity user){requireRole(user,UserRole.ADMIN);return reviews.findAllByOrderByCreatedAtDesc().stream().map(this::reviewResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public ReviewResponse moderateReview(UserEntity user,UUID id,String status){requireRole(user,UserRole.ADMIN);String value=clean(status);if(value==null)bad("Review status is required.");String normalized=value.toUpperCase(Locale.ROOT);if(!List.of("PUBLISHED","HIDDEN").contains(normalized))bad("Review status must be PUBLISHED or HIDDEN.");BookingReviewEntity review=reviews.findById(id).orElseThrow(this::notFound);review.moderate(normalized);BookingReviewEntity saved=reviews.save(review);audit.record(user,"REVIEW_MODERATED","REVIEW",id.toString(),Map.of("status",normalized));return reviewResponse(saved);}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WebsiteReviewResponse> adminWebsiteReviews(UserEntity user){requireRole(user,UserRole.ADMIN);return websiteReviews.findAllByOrderByCreatedAtDesc().stream().map(this::websiteReviewResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public WebsiteReviewResponse moderateWebsiteReview(UserEntity user,UUID id,String status){requireRole(user,UserRole.ADMIN);String value=clean(status);if(value==null)bad("Review status is required.");String normalized=value.toUpperCase(Locale.ROOT);if(!List.of("PUBLISHED","HIDDEN").contains(normalized))bad("Review status must be PUBLISHED or HIDDEN.");WebsiteReviewEntity review=websiteReviews.findById(id).orElseThrow(this::notFound);review.moderate(normalized);WebsiteReviewEntity saved=websiteReviews.save(review);audit.record(user,"WEBSITE_REVIEW_MODERATED","WEBSITE_REVIEW",id.toString(),Map.of("status",normalized));return websiteReviewResponse(saved);}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<NotificationResponse> listNotifications(UserEntity user){requireSignedIn(user);return notifications.findTop100ByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(this::notificationResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public NotificationResponse markNotificationRead(UserEntity user,UUID id){requireSignedIn(user);UserNotificationEntity n=notifications.findByIdAndUserId(id,user.getId()).orElseThrow(this::notFound);n.markRead();return notificationResponse(notifications.save(n));}
 @Transactional(transactionManager="transactionManager")
 public void markAllNotificationsRead(UserEntity user){requireSignedIn(user);notifications.findAllByUserIdAndReadAtIsNull(user.getId()).forEach(UserNotificationEntity::markRead);}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public AdminOverview adminOverview(UserEntity user){requireRole(user,UserRole.ADMIN);long customerCount=users.countByRolesContaining(UserRole.CUSTOMER);long designerCount=users.countByRolesContaining(UserRole.DESIGNER);long bookingCount=bookings.count();long pending=bookings.countByStatus("PENDING_APPROVAL");long reviewCount=reviews.count()+websiteReviews.count();long hidden=reviews.countByModerationStatus("HIDDEN")+websiteReviews.countByModerationStatus("HIDDEN");long unread=notifications.countByReadAtIsNull();long pendingApps=applications.countByStatusIgnoreCase("PENDING_REVIEW");return new AdminOverview(customerCount,designerCount,pendingApps,bookingCount,pending,reviewCount,hidden,unread,bookings.sumVerifiedPaidAmounts());}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<BookingResponse> adminRecentBookings(UserEntity user){requireRole(user,UserRole.ADMIN);return bookings.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC,"createdAt")).stream().limit(5).map(bookingService::response).toList();}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public AdminOperationPage adminOperations(UserEntity user,String type,String search,String status,int page,int size){
  requireRole(user,UserRole.ADMIN);String kind=clean(type).toUpperCase(Locale.ROOT);int safePage=Math.max(0,page),safeSize=Math.max(1,Math.min(size,100));List<AdminOperationItem> rows;
  if("CUSTOMERS".equals(kind)||"DESIGNERS".equals(kind)){
   UserRole role="CUSTOMERS".equals(kind)?UserRole.CUSTOMER:UserRole.DESIGNER;
   rows=users.findAll().stream().filter(u->u.getRoles().contains(role)).map(u->new AdminOperationItem(
     u.getId().toString(),null,u.getFullName(),u.getEmail(),role.name(),u.isEnabled()?"ACTIVE":"SUSPENDED",
     "CUSTOMERS".equals(kind)?u.getCustomerCode():u.getDesignerCode(),null,null,u.getCreatedAt())).toList();
  }else if("BOOKINGS".equals(kind)){
   rows=bookings.findAll().stream().map(b->new AdminOperationItem(b.getBookingReference(),b.getBookingReference(),b.getCustomerName(),b.getCustomerEmail(),b.getDesignerName(),b.getStatus(),b.getServiceName(),b.getPaymentStatus(),b.getAgreedAmount(),b.getCreatedAt())).toList();
  }else if("PAYMENTS".equals(kind)){
   rows=paymentAttempts.findAll().stream().map(p->new AdminOperationItem(p.getId().toString(),p.getBookingReference(),users.findById(p.getCustomerId()).map(UserEntity::getFullName).orElse("Customer"),users.findById(p.getCustomerId()).map(UserEntity::getEmail).orElse(""),p.getPaymentStage(),p.getStatus(),p.getProvider(),null,p.getAmount(),p.getCreatedAt())).toList();
  }else if("REFUNDS".equals(kind)){
   rows=bookings.findAll().stream().filter(b->"REFUND_DUE".equals(b.getPaymentStatus())).map(b->new AdminOperationItem(b.getBookingReference(),b.getBookingReference(),b.getCustomerName(),b.getCustomerEmail(),b.getDesignerName(),"PENDING","Verified payment requires refund reconciliation",b.getPaymentStatus(),b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount()),b.getUpdatedAt())).toList();
  }else{bad("Unknown admin operations type.");return new AdminOperationPage(List.of(),safePage,safeSize,0,0);}
  java.util.stream.Stream<AdminOperationItem> stream=rows.stream();if(StringUtils.hasText(status)&&!"ALL".equalsIgnoreCase(status))stream=stream.filter(r->matchesStatus(kind,status,r.status()));if(StringUtils.hasText(search)){String q=search.trim().toLowerCase(Locale.ROOT);stream=stream.filter(r->String.join(" ",String.valueOf(r.id()),String.valueOf(r.bookingReference()),String.valueOf(r.name()),String.valueOf(r.email()),String.valueOf(r.detail())).toLowerCase(Locale.ROOT).contains(q));}
  List<AdminOperationItem> filtered=stream.sorted(java.util.Comparator.comparing(AdminOperationItem::createdAt,java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder()))).toList();int from=Math.min(filtered.size(),safePage*safeSize),to=Math.min(filtered.size(),from+safeSize);return new AdminOperationPage(filtered.subList(from,to),safePage,safeSize,filtered.size(),(filtered.size()+safeSize-1)/safeSize);
 }

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<SupportTicketResponse> customerTickets(UserEntity user){requireTicketOwner(user);return tickets.findAllByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(this::ticketResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public SupportTicketResponse createTicket(UserEntity user,SupportTicketRequest request){requireTicketOwner(user);String category=clean(request.category()),description=clean(request.description());if(category==null||category.length()>80||description==null||description.length()>5000)bad("Support category and description are required (up to 5000 characters).");String reference=clean(request.bookingReference());BookingEntity booking=null;if(reference!=null){booking=bookings.findByBookingReference(reference).orElseThrow(this::notFound);if(!booking.getCustomerId().equals(user.getId())&&!booking.getDesignerId().equals(user.getId()))throw notFound();}
  SupportTicketEntity ticket=tickets.save(new SupportTicketEntity(user.getId(),booking==null?null:booking.getId(),reference,category,description));String link="/admin/support";for(UserEntity admin:users.findAll())if(admin.getRoles().contains(UserRole.ADMIN))notifications.save(new UserNotificationEntity(admin.getId(),"SUPPORT","New support ticket",user.getFullName()+" submitted a support request.",link,reference));return ticketResponse(ticket);}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<SupportTicketResponse> adminTickets(UserEntity user){requireRole(user,UserRole.ADMIN);return tickets.findAllByOrderByCreatedAtDesc().stream().map(this::ticketResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public SupportTicketResponse updateTicket(UserEntity user,UUID id,String status,String note){requireRole(user,UserRole.ADMIN);String value=clean(status);if(value==null)bad("Support ticket status is required.");String next=value.toUpperCase(Locale.ROOT);if(!List.of("OPEN","IN_PROGRESS","RESOLVED","CLOSED").contains(next))bad("Invalid support ticket status.");SupportTicketEntity ticket=tickets.findById(id).orElseThrow(this::notFound);ticket.update(next,clean(note));SupportTicketEntity saved=tickets.save(ticket);notifications.save(new UserNotificationEntity(saved.getUserId(),"SUPPORT","Support ticket updated","Your support request is now " + next.toLowerCase(Locale.ROOT).replace('_',' ') + ".","/customer/support",saved.getBookingReference()));audit.record(user,"SUPPORT_TICKET_UPDATED","SUPPORT_TICKET",id.toString(),Map.of("status",next));return ticketResponse(saved);}

 private WishlistResponse wishlistResponse(WishlistItemEntity i){return new WishlistResponse(i.getId(),i.getItemType(),i.getItemId(),readMap(i.getSnapshotJson()),i.getCreatedAt());}
 private ReviewResponse reviewResponse(BookingReviewEntity r){BookingEntity b=bookings.findById(r.getBookingId()).orElse(null);String customer=b==null?"Customer":b.getCustomerName(),designer=b==null?"Designer":b.getDesignerName();return new ReviewResponse(r.getId(),b==null?null:b.getBookingReference(),customer,designer,r.getRating(),r.getComment(),r.getDesignerResponse(),r.getModerationStatus(),r.getCreatedAt());}
 private WebsiteReviewResponse websiteReviewResponse(WebsiteReviewEntity review){BookingEntity b=bookings.findById(review.getBookingId()).orElse(null);return new WebsiteReviewResponse(review.getId(),b==null?null:b.getBookingReference(),b==null?"Customer":b.getCustomerName(),review.getRating(),review.getComment(),review.getModerationStatus(),review.getCreatedAt());}
 private void requirePaidCompletedBooking(BookingEntity booking){if(!"COMPLETED".equals(booking.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Only completed bookings can be reviewed.");if(!"PAID".equals(booking.getPaymentStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Pay the full booking balance before leaving a review.");}
 private NotificationResponse notificationResponse(UserNotificationEntity n){return new NotificationResponse(n.getId(),n.getType(),n.getTitle(),n.getMessage(),n.getLink(),n.getBookingReference(),n.getReadAt()!=null,n.getCreatedAt());}
 private SupportTicketResponse ticketResponse(SupportTicketEntity t){UserEntity owner=users.findById(t.getUserId()).orElse(null);String role=owner==null?"USER":owner.getRoles().stream().filter(r->r==UserRole.CUSTOMER||r==UserRole.DESIGNER).map(Enum::name).findFirst().orElse("USER");return new SupportTicketResponse(t.getId(),t.getSubject(),t.getCategory(),t.getDescription(),t.getBookingReference(),owner==null?"User":owner.getFullName(),role,t.getPriority(),t.getStatus(),t.getAdminNote(),t.getCreatedAt(),t.getUpdatedAt());}
 private Map<String,Object> readMap(String body){try{return json.readValue(body,new TypeReference<Map<String,Object>>(){});}catch(Exception e){return Map.of();}}
 private String write(Object value){try{return json.writeValueAsString(value);}catch(Exception e){throw new IllegalArgumentException("Could not serialize dashboard data.",e);}}
 private String clean(String value){return StringUtils.hasText(value)?value.trim():null;}
 private boolean matchesStatus(String kind,String requested,String actual){String wanted=requested.trim().toUpperCase(Locale.ROOT);String current=actual==null?"":actual.toUpperCase(Locale.ROOT);if("DESIGNERS".equals(kind)&&"APPROVED".equals(wanted))wanted="ACTIVE";if("PAYMENTS".equals(kind)&&"SUCCESS".equals(wanted))wanted="SUCCEEDED";if("BOOKINGS".equals(kind)&&"PENDING".equals(wanted))wanted="PENDING_APPROVAL";return wanted.equals(current);}
 private void requireSignedIn(UserEntity u){if(u==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in to access dashboard data.");}
 private void requireTicketOwner(UserEntity u){requireSignedIn(u);if(!u.getRoles().contains(UserRole.CUSTOMER)&&!u.getRoles().contains(UserRole.DESIGNER))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"A customer or designer account is required.");}
 private void requireRole(UserEntity u,UserRole role){requireSignedIn(u);if(!u.getRoles().contains(role))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"This dashboard action is not available for your account.");}
 private void bad(String message){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
 private ResponseStatusException notFound(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Dashboard item not found.");}
}
