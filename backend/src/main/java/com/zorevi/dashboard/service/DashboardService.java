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
import com.zorevi.customer.entity.CustomerProfileEntity;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.service.DesignerProfilePhotoStorage;
import com.zorevi.profile.image.service.ProfileImageService;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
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
 private final CustomerProfileRepository customerProfiles;
 private final DesignerProfileRepository designerProfiles;
 private final DesignerProfilePhotoStorage profilePhotos;
 private final ProfileImageService profileImages;

 @Autowired
 public DashboardService(DashboardPreferenceRepository preferences,WishlistItemRepository wishlist,BookingReviewRepository reviews,
   WebsiteReviewRepository websiteReviews,UserNotificationRepository notifications,BookingRepository bookings,UserRepository users,
   DesignerApplicationRepository applications,BookingService bookingService,BookingPaymentAttemptRepository paymentAttempts,
   SupportTicketRepository tickets,ObjectMapper json,AdminActionAuditService audit,
   CustomerProfileRepository customerProfiles,DesignerProfileRepository designerProfiles,DesignerProfilePhotoStorage profilePhotos,
   ProfileImageService profileImages){
  this.preferences=preferences;this.wishlist=wishlist;
  this.reviews=reviews;this.websiteReviews=websiteReviews;this.notifications=notifications;this.bookings=bookings;this.users=users;
  this.applications=applications;this.bookingService=bookingService;this.paymentAttempts=paymentAttempts;this.tickets=tickets;
  this.json=json;this.audit=audit;
  this.customerProfiles=customerProfiles;this.designerProfiles=designerProfiles;this.profilePhotos=profilePhotos;
  this.profileImages=profileImages;
 }

 public DashboardService(DashboardPreferenceRepository preferences,WishlistItemRepository wishlist,BookingReviewRepository reviews,
   WebsiteReviewRepository websiteReviews,UserNotificationRepository notifications,BookingRepository bookings,UserRepository users,
   DesignerApplicationRepository applications,BookingService bookingService,BookingPaymentAttemptRepository paymentAttempts,
   SupportTicketRepository tickets,ObjectMapper json,AdminActionAuditService audit,
   CustomerProfileRepository customerProfiles,DesignerProfileRepository designerProfiles,DesignerProfilePhotoStorage profilePhotos){
  this(preferences,wishlist,reviews,websiteReviews,notifications,bookings,users,applications,bookingService,paymentAttempts,tickets,json,audit,customerProfiles,designerProfiles,profilePhotos,null);
 }

 public DashboardService(DashboardPreferenceRepository preferences,WishlistItemRepository wishlist,BookingReviewRepository reviews,
   WebsiteReviewRepository websiteReviews,UserNotificationRepository notifications,BookingRepository bookings,UserRepository users,
   DesignerApplicationRepository applications,BookingService bookingService,BookingPaymentAttemptRepository paymentAttempts,
   SupportTicketRepository tickets,ObjectMapper json,AdminActionAuditService audit){
  this(preferences,wishlist,reviews,websiteReviews,notifications,bookings,users,applications,bookingService,paymentAttempts,tickets,json,audit,null,null,new DesignerProfilePhotoStorage("./data/designer-applications"),null);
 }

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public PreferencesResponse getPreferences(UserEntity user){requireSignedIn(user);return preferences.findById(user.getId()).map(p->new PreferencesResponse(readMap(p.getPreferencesJson()),p.getUpdatedAt())).orElse(new PreferencesResponse(Map.of(),null));}
 @Transactional(transactionManager="transactionManager")
 public PreferencesResponse savePreferences(UserEntity user,Map<String,Object> values){requireSignedIn(user);String body=write(values==null?Map.of():values);if(body.length()>20000)bad("Settings payload is too large.");DashboardPreferenceEntity p=preferences.findById(user.getId()).orElseGet(()->new DashboardPreferenceEntity(user.getId(),"{}"));p.update(body);preferences.save(p);return new PreferencesResponse(readMap(body),p.getUpdatedAt());}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WishlistResponse> listWishlist(UserEntity user){requireRole(user,UserRole.CUSTOMER);return wishlist.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::wishlistResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public WishlistResponse addWishlist(UserEntity user,WishlistRequest request){requireRole(user,UserRole.CUSTOMER);if(request==null)bad("Wishlist data is required.");String requestedType=clean(request.type()).toUpperCase(Locale.ROOT);String type="DESIGNER".equals(requestedType)?"PERSONAL_STYLIST":requestedType;String id=clean(request.itemId());if(id==null||id.length()>120)bad("A valid item id is required.");
  if(!List.of("PERSONAL_STYLIST","MALL").contains(type))bad("Wishlist type must be PERSONAL_STYLIST or MALL.");
  String snapshot=write(request.item()==null?Map.of():request.item());if(snapshot.length()>10000)bad("Wishlist item details are too large.");
  WishlistItemEntity item=wishlist.findByCustomerIdAndItemTypeAndItemId(user.getId(),type,id).orElseGet(()->wishlist.save(new WishlistItemEntity(user.getId(),type,id,snapshot)));return wishlistResponse(item);
 }
 @Transactional(transactionManager="transactionManager")
 public void removeWishlist(UserEntity user,String type,String id){requireRole(user,UserRole.CUSTOMER);String kind=clean(type),itemId=clean(id);if(kind==null||itemId==null)throw notFound();kind=kind.toUpperCase(Locale.ROOT);if("DESIGNER".equals(kind))kind="PERSONAL_STYLIST";WishlistItemEntity item=wishlist.findByCustomerIdAndItemTypeAndItemId(user.getId(),kind,itemId).orElseThrow(this::notFound);wishlist.delete(item);}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<ReviewResponse> customerReviews(UserEntity user){requireRole(user,UserRole.CUSTOMER);return reviews.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::reviewResponse).toList();}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<ReviewResponse> designerReviews(UserEntity user){requireRole(user,UserRole.PERSONAL_STYLIST);return reviews.findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(user.getId(),"PUBLISHED").stream().map(this::reviewResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public ReviewResponse addReview(UserEntity user,ReviewRequest request){requireRole(user,UserRole.CUSTOMER);if(request.rating()<1||request.rating()>5)bad("Rating must be between 1 and 5.");String comment=clean(request.comment());if(comment==null||comment.length()>4000)bad("Review text must contain 1 to 4000 characters.");BookingEntity booking=bookings.findByBookingReferenceAndCustomerId(request.bookingReference(),user.getId()).orElseThrow(this::notFound);requirePaidCompletedBooking(booking);if(reviews.findByBookingId(booking.getId()).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"This booking already has a personal stylist review.");return reviewResponse(reviews.save(new BookingReviewEntity(booking.getId(),user.getId(),booking.getDesignerId(),request.rating(),comment)));}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WebsiteReviewResponse> customerWebsiteReviews(UserEntity user){requireRole(user,UserRole.CUSTOMER);return websiteReviews.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::websiteReviewResponse).toList();}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<WebsiteReviewResponse> publicWebsiteReviews(){return websiteReviews.findAllByModerationStatusOrderByCreatedAtDesc("PUBLISHED").stream().map(this::websiteReviewResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public WebsiteReviewResponse addWebsiteReview(UserEntity user,WebsiteReviewRequest request){requireRole(user,UserRole.CUSTOMER);if(request.rating()<1||request.rating()>5)bad("Rating must be between 1 and 5.");String comment=clean(request.comment());if(comment==null||comment.length()>4000)bad("Review text must contain 1 to 4000 characters.");BookingEntity booking=bookings.findByBookingReferenceAndCustomerId(request.bookingReference(),user.getId()).orElseThrow(this::notFound);requirePaidCompletedBooking(booking);if(websiteReviews.findByBookingId(booking.getId()).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"This booking already has a website review.");return websiteReviewResponse(websiteReviews.save(new WebsiteReviewEntity(booking.getId(),user.getId(),request.rating(),comment)));}
 @Transactional(transactionManager="transactionManager")
 public ReviewResponse respondToReview(UserEntity user,UUID reviewId,String response){requireRole(user,UserRole.PERSONAL_STYLIST);String text=clean(response);if(text==null||text.length()>2000)bad("Response must contain 1 to 2000 characters.");BookingReviewEntity review=reviews.findByIdAndDesignerId(reviewId,user.getId()).orElseThrow(this::notFound);review.respond(text);return reviewResponse(reviews.save(review));}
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
 public AdminOverview adminOverview(UserEntity user){requireRole(user,UserRole.ADMIN);long customerCount=users.countWithExclusiveRole(UserRole.CUSTOMER);long designerCount=users.countWithExclusiveRole(UserRole.PERSONAL_STYLIST);long bookingCount=bookings.count();long pending=bookings.countByStatus("PENDING_APPROVAL");long reviewCount=reviews.count()+websiteReviews.count();long hidden=reviews.countByModerationStatus("HIDDEN")+websiteReviews.countByModerationStatus("HIDDEN");long unread=notifications.countByReadAtIsNull();long pendingApps=applications.countByStatusIgnoreCase("PENDING_REVIEW");return new AdminOverview(customerCount,designerCount,pendingApps,bookingCount,pending,reviewCount,hidden,unread,bookings.sumVerifiedPaidAmounts());}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<BookingResponse> adminRecentBookings(UserEntity user){requireRole(user,UserRole.ADMIN);return bookings.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC,"createdAt")).stream().limit(5).map(bookingService::response).toList();}

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public AdminOperationPage adminOperations(UserEntity user,String type,String search,String status,int page,int size){
  requireRole(user,UserRole.ADMIN);String kind=clean(type).toUpperCase(Locale.ROOT);int safePage=Math.max(0,page),safeSize=Math.max(1,Math.min(size,100));List<AdminOperationItem> rows;
  if("CUSTOMERS".equals(kind)){
   List<UserEntity> customerUsers=users.findAll().stream().filter(u->u.hasExclusiveRole(UserRole.CUSTOMER)).toList();
   Map<UUID,CustomerProfileEntity> profileMap=new HashMap<>();
   if(customerProfiles!=null){for(CustomerProfileEntity cp:customerProfiles.findAll()){profileMap.put(cp.getUserId(),cp);}}
   Map<UUID,Long> bookingCountMap=new HashMap<>();
   Map<UUID,BigDecimal> spentMap=new HashMap<>();
   for(BookingEntity b:bookings.findAll()){
    bookingCountMap.merge(b.getCustomerId(),1L,Long::sum);
    BigDecimal paid=(b.getPaidAdvanceAmount()==null?BigDecimal.ZERO:b.getPaidAdvanceAmount()).add(b.getPaidBalanceAmount()==null?BigDecimal.ZERO:b.getPaidBalanceAmount());
    spentMap.merge(b.getCustomerId(),paid,BigDecimal::add);
   }
   List<UUID> customerIds=customerUsers.stream().map(UserEntity::getId).toList();
   Map<UUID,String> centralCustomerUrls=profileImages!=null?profileImages.publicUrls(customerIds):Map.of();
   rows=customerUsers.stream().map(u->{
    CustomerProfileEntity cp=profileMap.get(u.getId());
    String phone=cp!=null?cp.getPhoneNumber():null;
    String city=cp!=null?cp.getCity():null;
    List<String> prefs=cp!=null?readStringList(cp.getStylePreferencesJson()):List.of();
    long count=bookingCountMap.getOrDefault(u.getId(),0L);
    BigDecimal spent=spentMap.getOrDefault(u.getId(),BigDecimal.ZERO);
    String avatar=centralCustomerUrls.get(u.getId());
    return new AdminOperationItem(u.getId().toString(),null,u.getFullName(),u.getEmail(),"CUSTOMER",u.isEnabled()?"ACTIVE":"SUSPENDED",
      u.getCustomerCode(),null,spent,u.getCreatedAt(),phone,city,u.getCustomerCode(),null,prefs,null,null,count,spent,null,avatar,u.isEmailVerified(),null,null,null,null,null,null,null);
   }).toList();
  }else if("DESIGNERS".equals(kind)){
   List<UserEntity> designerUsers=users.findAll().stream().filter(u->u.hasExclusiveRole(UserRole.PERSONAL_STYLIST)).toList();
   Map<UUID,DesignerProfileEntity> profileMap=new HashMap<>();
   if(designerProfiles!=null){for(DesignerProfileEntity dp:designerProfiles.findAll()){profileMap.put(dp.getUserId(),dp);}}
   Map<UUID,Long> bookingCountMap=new HashMap<>();
   Map<UUID,BigDecimal> revenueMap=new HashMap<>();
   for(BookingEntity b:bookings.findAll()){
    bookingCountMap.merge(b.getDesignerId(),1L,Long::sum);
    BigDecimal paid=(b.getPaidAdvanceAmount()==null?BigDecimal.ZERO:b.getPaidAdvanceAmount()).add(b.getPaidBalanceAmount()==null?BigDecimal.ZERO:b.getPaidBalanceAmount());
    revenueMap.merge(b.getDesignerId(),paid,BigDecimal::add);
   }
   List<UUID> designerIds=designerUsers.stream().map(UserEntity::getId).toList();
   Map<UUID,BookingReviewRepository.PublicReviewStats> reviewStatsMap=new HashMap<>();
   if(!designerIds.isEmpty()){
    for(BookingReviewRepository.PublicReviewStats st:reviews.findPublicStatsByDesignerIdIn(designerIds)){
     reviewStatsMap.put(st.getDesignerId(),st);
    }
   }
   Map<UUID,String> centralDesignerUrls=profileImages!=null?profileImages.publicUrls(designerIds):Map.of();
   rows=designerUsers.stream().map(u->{
    DesignerProfileEntity dp=profileMap.get(u.getId());
    String displayName=dp!=null&&StringUtils.hasText(dp.getDisplayName())?dp.getDisplayName():u.getFullName();
    String phone=dp!=null?dp.getPhone():null;
    String city=dp!=null?dp.getCity():null;
    String title=dp!=null?dp.getTitle():null;
    String experience=dp!=null?dp.getExperience():null;
    List<String> specs=dp!=null?readStringList(dp.getSpecializationsJson()):List.of();
    BigDecimal startingPrice=dp!=null?dp.getStartingPrice():null;
    String avatar=centralDesignerUrls.get(u.getId());
    if(avatar==null&&dp!=null&&profilePhotos!=null){avatar=profilePhotos.existingPublicUrl(u.getId(),dp.getProfileImagePath());}
    boolean directoryActive=dp!=null&&dp.isActive();
    boolean verified=u.isEnabled()&&directoryActive;
    BookingReviewRepository.PublicReviewStats st=reviewStatsMap.get(u.getId());
    double avgRating=(st!=null&&st.getAverageRating()!=null)?Math.round(st.getAverageRating()*10.0)/10.0:0.0;
    long revCount=(st!=null&&st.getReviewCount()!=null)?st.getReviewCount():0L;
    long count=bookingCountMap.getOrDefault(u.getId(),0L);
    BigDecimal revenue=revenueMap.getOrDefault(u.getId(),BigDecimal.ZERO);
    String accountStatus=!u.isEnabled()?"SUSPENDED":(directoryActive?"ACTIVE":"INACTIVE");
    return new AdminOperationItem(u.getId().toString(),null,displayName,u.getEmail(),"DESIGNER",accountStatus,
      u.getDesignerCode(),null,startingPrice,u.getCreatedAt(),phone,city,title,experience,specs,avgRating,revCount,count,revenue,startingPrice,avatar,verified,directoryActive,null,null,null,null,null,null);
   }).toList();
  }else if("BOOKINGS".equals(kind)){
   Map<UUID,CustomerProfileEntity> cpMap=new HashMap<>();
   if(customerProfiles!=null){for(CustomerProfileEntity cp:customerProfiles.findAll()){cpMap.put(cp.getUserId(),cp);}}
   Map<UUID,DesignerProfileEntity> dpMap=new HashMap<>();
   if(designerProfiles!=null){for(DesignerProfileEntity dp:designerProfiles.findAll()){dpMap.put(dp.getUserId(),dp);}}
   rows=bookings.findAll().stream().map(b->{
    CustomerProfileEntity cp=cpMap.get(b.getCustomerId());
    DesignerProfileEntity dp=dpMap.get(b.getDesignerId());
    String custPhone=cp!=null?cp.getPhoneNumber():null;
    String desPhone=dp!=null?dp.getPhone():null;
    String city=StringUtils.hasText(b.getMeetingLocation())?b.getMeetingLocation():(dp!=null?dp.getCity():null);
    BigDecimal paidTotal=(b.getPaidAdvanceAmount()==null?BigDecimal.ZERO:b.getPaidAdvanceAmount()).add(b.getPaidBalanceAmount()==null?BigDecimal.ZERO:b.getPaidBalanceAmount());
    return new AdminOperationItem(b.getBookingReference(),b.getBookingReference(),b.getCustomerName(),b.getCustomerEmail(),b.getDesignerName(),b.getStatus(),b.getServiceName(),b.getPaymentStatus(),b.getAgreedAmount(),b.getCreatedAt(),
      custPhone,city,b.getOccasion(),null,List.of(),null,null,null,paidTotal,null,null,null,null,
      b.getScheduledDate()==null?null:b.getScheduledDate().toString(),
      b.getStartTime()==null?null:b.getStartTime().toString(),
      b.getDesignerName(),desPhone,b.getCancellationType(),b.getRefundStatus());
   }).toList();
  }else if("PAYMENTS".equals(kind)){
   List<BookingPaymentAttemptEntity> attempts=paymentAttempts.findAll();
   List<UUID> custIds=attempts.stream().map(BookingPaymentAttemptEntity::getCustomerId).distinct().toList();
   Map<UUID,UserEntity> userMap=new HashMap<>();
   if(!custIds.isEmpty()){for(UserEntity cu:users.findAllById(custIds)){userMap.put(cu.getId(),cu);}}
   rows=attempts.stream().map(p->{
    UserEntity cu=userMap.get(p.getCustomerId());
    return new AdminOperationItem(p.getId().toString(),p.getBookingReference(),cu!=null?cu.getFullName():"Customer",cu!=null?cu.getEmail():"",p.getPaymentStage(),p.getStatus(),p.getProvider(),null,p.getAmount(),p.getCreatedAt());
   }).toList();
  }else if("REFUNDS".equals(kind)){
   rows=bookings.findAll().stream().filter(b->"REFUND_DUE".equals(b.getPaymentStatus())).map(b->new AdminOperationItem(b.getBookingReference(),b.getBookingReference(),b.getCustomerName(),b.getCustomerEmail(),b.getDesignerName(),"PENDING","Verified payment requires refund reconciliation",b.getPaymentStatus(),b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount()),b.getUpdatedAt())).toList();
  }else{bad("Unknown admin operations type.");return new AdminOperationPage(List.of(),safePage,safeSize,0,0);}
  java.util.stream.Stream<AdminOperationItem> stream=rows.stream();if(StringUtils.hasText(status)&&!"ALL".equalsIgnoreCase(status))stream=stream.filter(r->matchesStatus(kind,status,r.status()));if(StringUtils.hasText(search)){String q=search.trim().toLowerCase(Locale.ROOT);stream=stream.filter(r->String.join(" ",String.valueOf(r.id()),String.valueOf(r.bookingReference()),String.valueOf(r.name()),String.valueOf(r.email()),String.valueOf(r.detail()),String.valueOf(r.city()),String.valueOf(r.title()),String.valueOf(r.phone()),String.valueOf(r.counterpartyName()),String.join(" ",r.specializations()==null?List.of():r.specializations())).toLowerCase(Locale.ROOT).contains(q));}
  List<AdminOperationItem> filtered=stream.sorted(java.util.Comparator.comparing(AdminOperationItem::createdAt,java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder()))).toList();int from=Math.min(filtered.size(),safePage*safeSize),to=Math.min(filtered.size(),from+safeSize);return new AdminOperationPage(filtered.subList(from,to),safePage,safeSize,filtered.size(),(filtered.size()+safeSize-1)/safeSize);
 }

 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<SupportTicketResponse> customerTickets(UserEntity user){requireTicketOwner(user);return tickets.findAllByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(this::ticketResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public SupportTicketResponse createTicket(UserEntity user,SupportTicketRequest request){requireTicketOwner(user);String category=clean(request.category()),description=clean(request.description());if(category==null||category.length()>80||description==null||description.length()>5000)bad("Support category and description are required (up to 5000 characters).");String reference=clean(request.bookingReference());BookingEntity booking=null;if(reference!=null){booking=bookings.findByBookingReference(reference).orElseThrow(this::notFound);if(!booking.getCustomerId().equals(user.getId())&&!booking.getDesignerId().equals(user.getId()))throw notFound();}
  SupportTicketEntity ticket=tickets.save(new SupportTicketEntity(user.getId(),booking==null?null:booking.getId(),reference,category,description));String link="/admin/support";for(UserEntity admin:users.findAll())if(admin.hasExclusiveRole(UserRole.ADMIN))notifications.save(new UserNotificationEntity(admin.getId(),"SUPPORT","New support ticket",user.getFullName()+" submitted a support request.",link,reference));return ticketResponse(ticket);}
 @Transactional(readOnly=true,transactionManager="transactionManager")
 public List<SupportTicketResponse> adminTickets(UserEntity user){requireRole(user,UserRole.ADMIN);return tickets.findAllByOrderByCreatedAtDesc().stream().map(this::ticketResponse).toList();}
 @Transactional(transactionManager="transactionManager")
 public SupportTicketResponse updateTicket(UserEntity user,UUID id,String status,String note){requireRole(user,UserRole.ADMIN);String value=clean(status);if(value==null)bad("Support ticket status is required.");String next=value.toUpperCase(Locale.ROOT);if(!List.of("OPEN","IN_PROGRESS","RESOLVED","CLOSED").contains(next))bad("Invalid support ticket status.");SupportTicketEntity ticket=tickets.findById(id).orElseThrow(this::notFound);ticket.update(next,clean(note));SupportTicketEntity saved=tickets.save(ticket);notifications.save(new UserNotificationEntity(saved.getUserId(),"SUPPORT","Support ticket updated","Your support request is now " + next.toLowerCase(Locale.ROOT).replace('_',' ') + ".","/customer/support",saved.getBookingReference()));audit.record(user,"SUPPORT_TICKET_UPDATED","SUPPORT_TICKET",id.toString(),Map.of("status",next));return ticketResponse(saved);}

 private WishlistResponse wishlistResponse(WishlistItemEntity i){String legacyType="PERSONAL_STYLIST".equals(i.getItemType())?"DESIGNER":i.getItemType();return new WishlistResponse(i.getId(),legacyType,i.getItemId(),readMap(i.getSnapshotJson()),i.getCreatedAt());}
 private ReviewResponse reviewResponse(BookingReviewEntity r){BookingEntity b=bookings.findById(r.getBookingId()).orElse(null);String customer=b==null?"Customer":b.getCustomerName(),designer=b==null?"Personal Stylist":b.getDesignerName();return new ReviewResponse(r.getId(),r.getCustomerId(),r.getDesignerId(),b==null?null:b.getBookingReference(),customer,designer,r.getRating(),r.getComment(),r.getDesignerResponse(),r.getModerationStatus(),r.getCreatedAt());}
 private WebsiteReviewResponse websiteReviewResponse(WebsiteReviewEntity review){BookingEntity b=bookings.findById(review.getBookingId()).orElse(null);return new WebsiteReviewResponse(review.getId(),review.getCustomerId(),b==null?null:b.getBookingReference(),b==null?"Customer":b.getCustomerName(),review.getRating(),review.getComment(),review.getModerationStatus(),review.getCreatedAt());}
 private void requirePaidCompletedBooking(BookingEntity booking){if(!"COMPLETED".equals(booking.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Only completed bookings can be reviewed.");if(!"PAID".equals(booking.getPaymentStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Pay the full booking balance before leaving a review.");}
 private NotificationResponse notificationResponse(UserNotificationEntity n){return new NotificationResponse(n.getId(),n.getType(),n.getTitle(),n.getMessage(),n.getLink(),n.getBookingReference(),n.getReadAt()!=null,n.getCreatedAt());}
 private SupportTicketResponse ticketResponse(SupportTicketEntity t){UserEntity owner=users.findById(t.getUserId()).orElse(null);String role=owner==null?"USER":owner.exclusiveRole().filter(r->r==UserRole.CUSTOMER||r==UserRole.PERSONAL_STYLIST).map(Enum::name).orElse("USER");return new SupportTicketResponse(t.getId(),t.getSubject(),t.getCategory(),t.getDescription(),t.getBookingReference(),owner==null?"User":owner.getFullName(),role,t.getPriority(),t.getStatus(),t.getAdminNote(),t.getCreatedAt(),t.getUpdatedAt());}
 private Map<String,Object> readMap(String body){try{return json.readValue(body,new TypeReference<Map<String,Object>>(){});}catch(Exception e){return Map.of();}}
 private List<String> readStringList(String body){if(!StringUtils.hasText(body))return List.of();try{return json.readValue(body,new TypeReference<List<String>>(){});}catch(Exception e){return List.of();}}
 private String write(Object value){try{return json.writeValueAsString(value);}catch(Exception e){throw new IllegalArgumentException("Could not serialize dashboard data.",e);}}
 private String clean(String value){return StringUtils.hasText(value)?value.trim():null;}
 private boolean matchesStatus(String kind,String requested,String actual){String wanted=requested.trim().toUpperCase(Locale.ROOT);String current=actual==null?"":actual.toUpperCase(Locale.ROOT);if("DESIGNERS".equals(kind)&&"APPROVED".equals(wanted))wanted="ACTIVE";if("DESIGNERS".equals(kind)&&"PENDING".equals(wanted))wanted="INACTIVE";if("PAYMENTS".equals(kind)&&"SUCCESS".equals(wanted))wanted="SUCCEEDED";if("BOOKINGS".equals(kind)&&"PENDING".equals(wanted))wanted="PENDING_APPROVAL";return wanted.equals(current);}
 private void requireSignedIn(UserEntity u){if(u==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in to access dashboard data.");}
 private void requireTicketOwner(UserEntity u){requireSignedIn(u);if(!u.hasExclusiveRole(UserRole.CUSTOMER)&&!u.hasExclusiveRole(UserRole.PERSONAL_STYLIST))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"A customer or personal stylist account is required.");}
 private void requireRole(UserEntity u,UserRole role){requireSignedIn(u);if(!u.hasExclusiveRole(role))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"This dashboard action is not available for your account.");}
 private void bad(String message){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
 private ResponseStatusException notFound(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Dashboard item not found.");}
}
