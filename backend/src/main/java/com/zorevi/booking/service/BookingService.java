package com.zorevi.booking.service;

import com.zorevi.booking.dto.BookingDtos.*;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.entity.BookingHistoryEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingService {
    private final BookingRepository bookings;
    private final BookingHistoryRepository history;
    private final UserRepository users;
    private final DesignerProfileRepository profiles;
    private final DesignerServiceRepository services;
    private final DesignerAvailabilityService availability;
    private final UserNotificationRepository notifications;
    private final BookingRefundRepository refunds;
    private final ZorWalletService wallet;

    public BookingService(BookingRepository bookings, BookingHistoryRepository history, UserRepository users,
            DesignerProfileRepository profiles, DesignerServiceRepository services,
            DesignerAvailabilityService availability, UserNotificationRepository notifications,
            BookingRefundRepository refunds) {
        this(bookings,history,users,profiles,services,availability,notifications,refunds,null);
    }
    @Autowired
    public BookingService(BookingRepository bookings, BookingHistoryRepository history, UserRepository users,
            DesignerProfileRepository profiles, DesignerServiceRepository services,
            DesignerAvailabilityService availability, UserNotificationRepository notifications,
            BookingRefundRepository refunds,ZorWalletService wallet) {
        this.bookings = bookings; this.history = history; this.users = users;
        this.profiles = profiles; this.services = services; this.availability = availability;
        this.notifications = notifications; this.refunds = refunds;
        this.wallet=wallet;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse create(UserEntity customer, CreateBookingRequest request) {
        requireRole(customer, UserRole.CUSTOMER);
        if (!customer.isEmailVerified()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before booking.");
        UserEntity designer = resolveDesigner(request);
        DesignerProfileEntity profile = profiles.findByUserIdForUpdate(designer.getId())
                .filter(DesignerProfileEntity::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Active designer profile not found."));
        LocalTime start = parseTime(request.time());
        DesignerServiceEntity service = resolveService(designer.getId(), request);
        int duration = service == null ? 60 : service.getDurationMinutes();
        if (duration < 1 || duration > 720) throw new ResponseStatusException(HttpStatus.CONFLICT, "The selected service has an invalid duration.");
        LocalTime end = start.plusMinutes(duration);
        if (!end.isAfter(start)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A session must end on the same day it starts.");
        availability.assertSlotAvailable(designer.getId(), request.date(), start, end, null);
        BigDecimal amount = service == null ? profile.getStartingPrice() : service.getPrice();
        if (amount == null || amount.signum() <= 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "The designer has not configured a paid service price.");
        BigDecimal advance = amount.multiply(new BigDecimal("0.30")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal balance = amount.subtract(advance).setScale(2, RoundingMode.HALF_UP);
        String serviceName = service == null ? (StringUtils.hasText(request.serviceName()) ? request.serviceName().trim() : "Styling consultation") : service.getName();
        String reference = "ZV-" + UUID.randomUUID().toString().toUpperCase(Locale.ROOT);
        BookingEntity booking = new BookingEntity(reference, customer.getId(), designer.getId(), service == null ? null : service.getId(),
                customer.getFullName(), customer.getEmail(), profile.getDisplayName(), designer.getDesignerCode(), serviceName,
                clean(request.occasion()), request.date(), start, end, duration, amount, advance, balance,
                request.meetingType().trim(), clean(request.hubKey()), clean(request.meetingLocation()), clean(request.meetingAddress()),
                clean(request.meetingPoint()), clean(request.shoppingBudget()), clean(request.notes()));
        booking = bookings.save(booking);
        history.save(new BookingHistoryEntity(booking.getId(), customer.getId(), "CUSTOMER", "REQUEST_SUBMITTED", null,
                booking.getStatus(), null, null, null, null, booking.getScheduledDate(), booking.getStartTime(), booking.getEndTime()));
        notifications.save(new UserNotificationEntity(designer.getId(), "BOOKING", "New booking request",
                customer.getFullName() + " requested " + serviceName + ".", "/designer/booking-requests", reference));
        return response(booking);
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<BookingResponse> list(UserEntity user) {
        if (user.getRoles().contains(UserRole.CUSTOMER) || user.getRoles().contains(UserRole.DESIGNER)) {
            java.util.Map<UUID, BookingEntity> combined = new java.util.LinkedHashMap<>();
            if (user.getRoles().contains(UserRole.CUSTOMER)) bookings.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).forEach(b -> combined.put(b.getId(), b));
            if (user.getRoles().contains(UserRole.DESIGNER)) bookings.findAllByDesignerIdOrderByCreatedAtDesc(user.getId()).forEach(b -> combined.put(b.getId(), b));
            return combined.values().stream().sorted(java.util.Comparator.comparing(BookingEntity::getCreatedAt).reversed()).map(this::response).toList();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bookings are available to customer and designer accounts.");
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public BookingResponse get(UserEntity user, String reference) { return response(participantBooking(user, reference)); }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<HistoryResponse> getHistory(UserEntity user, String reference) {
        BookingEntity booking = participantBooking(user, reference);
        return history.findAllByBookingIdOrderByCreatedAtAsc(booking.getId()).stream().map(h -> new HistoryResponse(h.getId(), h.getActorId(), h.getActorRole(), h.getAction(), h.getPreviousStatus(), h.getNewStatus(), h.getReason(), date(h.getPreviousDate()), time(h.getPreviousStartTime()), time(h.getPreviousEndTime()), date(h.getProposedDate()), time(h.getProposedStartTime()), time(h.getProposedEndTime()), h.getCreatedAt())).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse accept(UserEntity actor, String ref) {
        requireRole(actor, UserRole.DESIGNER); BookingEntity b = designerBookingForUpdate(actor, ref); requireStatus(b, "PENDING_APPROVAL");
        change(b, actor, "ACCEPTED", "AWAITING_PAYMENT", null, null, true);
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse decline(UserEntity actor, String ref, DeclineRequest request) {
        requireRole(actor, UserRole.DESIGNER); BookingEntity b = designerBookingForUpdate(actor, ref);
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED").contains(b.getStatus())) conflict("This booking can no longer be declined.");
        change(b, actor, "DECLINED", "DECLINED", request.reason().trim(), null, false); return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse propose(UserEntity actor, String ref, ProposeSlotRequest request) {
        requireRole(actor, UserRole.DESIGNER); BookingEntity b = designerBookingForUpdate(actor, ref);
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED").contains(b.getStatus())) conflict("This booking can no longer be rescheduled.");
        profiles.findByUserIdForUpdate(actor.getId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Designer profile not found."));
        LocalDate oldDate = b.getScheduledDate(); LocalTime oldStart = b.getStartTime(), oldEnd = b.getEndTime(); String oldStatus = b.getStatus();
        LocalTime start = parseTime(request.time()), end = start.plusMinutes(b.getDurationMinutes());
        if (!end.isAfter(start)) conflict("A session must end on the same day it starts.");
        availability.assertSlotAvailable(actor.getId(), request.date(), start, end, ref);
        b.propose(request.date(), start, end, clean(request.note()));
        bookings.save(b);
        history.save(new BookingHistoryEntity(b.getId(), actor.getId(), "DESIGNER", "ALTERNATIVE_PROPOSED", oldStatus, b.getStatus(), clean(request.note()), oldDate, oldStart, oldEnd, request.date(), start, end));
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse requestReschedule(UserEntity actor, String ref, ProposeSlotRequest request) {
        requireRole(actor,UserRole.CUSTOMER);
        BookingEntity b=customerBookingForUpdate(actor,ref);
        if(!List.of("CONFIRMED","AWAITING_PAYMENT").contains(b.getStatus()))conflict("This booking cannot be rescheduled now.");
        if(b.isFreeRescheduleUsed())conflict("The free reschedule has already been used.");
        ZonedDateTime sessionStart=ZonedDateTime.of(b.getScheduledDate(),b.getStartTime(),ZoneId.of("Asia/Kolkata"));
        if(Duration.between(ZonedDateTime.now(ZoneId.of("Asia/Kolkata")),sessionStart).toHours()<12)conflict("Free rescheduling requires at least 12 hours before the session.");
        LocalTime start=parseTime(request.time()), end=start.plusMinutes(b.getDurationMinutes());
        availability.assertSlotAvailable(b.getDesignerId(),request.date(),start,end,ref);
        b.markFreeRescheduleUsed();
        b.propose(request.date(),start,end,clean(request.note()));
        bookings.save(b);
        history.save(new BookingHistoryEntity(b.getId(),actor.getId(),"CUSTOMER","CUSTOMER_RESCHEDULE_REQUESTED","CONFIRMED",b.getStatus(),clean(request.note()),
                b.getScheduledDate(),b.getStartTime(),b.getEndTime(),request.date(),start,end));
        notifications.save(new UserNotificationEntity(b.getDesignerId(),"BOOKING","Reschedule request","A customer requested a new time for booking "+b.getBookingReference()+".","/designer/booking-requests",b.getBookingReference()));
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse acceptProposal(UserEntity actor, String ref) {
        requireRole(actor, UserRole.CUSTOMER); BookingEntity b = customerBookingForUpdate(actor, ref); requireStatus(b, "ALTERNATIVE_PROPOSED");
        change(b, actor, "ALTERNATIVE_ACCEPTED", "AWAITING_PAYMENT", null, null, true); return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse cancel(UserEntity actor, String ref, CancelRequest request) {
        BookingEntity b = participantBookingForUpdate(actor, ref);
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED", "AWAITING_PAYMENT", "CONFIRMED").contains(b.getStatus())) conflict("This booking can no longer be cancelled.");
        String reason = clean(request.reason());
        change(b, actor, "CANCELLED", "CANCELLED", reason, null, false);
        BigDecimal paidAmount = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());
        if (paidAmount.signum() > 0) {
            BigDecimal refundPercent;
            String policyReason;
            boolean designerInitiated = actor.getRoles().contains(UserRole.DESIGNER);
            ZonedDateTime sessionStart=ZonedDateTime.of(b.getScheduledDate(),b.getStartTime(),ZoneId.of("Asia/Kolkata"));
            long hoursUntil=Duration.between(ZonedDateTime.now(ZoneId.of("Asia/Kolkata")),sessionStart).toHours();
            boolean gracePeriod= !designerInitiated
                    && b.getUpdatedAt()!=null
                    && Duration.between(b.getUpdatedAt(),Instant.now()).toMinutes()<=30
                    && Duration.between(ZonedDateTime.now(ZoneId.of("Asia/Kolkata")),sessionStart).toHours()>=4;
            if(designerInitiated){
                refundPercent=new BigDecimal("100");
                policyReason="DESIGNER_CANCELLATION";
            }else if(gracePeriod){
                refundPercent=new BigDecimal("100");
                policyReason="PAYMENT_GRACE_PERIOD";
            }else if(hoursUntil>24){
                refundPercent=new BigDecimal("100");
                policyReason="MORE_THAN_24_HOURS";
            }else if(hoursUntil>=6){
                refundPercent=new BigDecimal("50");
                policyReason="6_TO_24_HOURS";
            }else{
                refundPercent=BigDecimal.ZERO;
                policyReason="LESS_THAN_6_HOURS";
            }
            BigDecimal refundAmount=paidAmount.multiply(refundPercent).divide(new BigDecimal("100")).setScale(2,RoundingMode.HALF_UP);
            BigDecimal designerCompensation=paidAmount.subtract(refundAmount);
            b.recordCancellationPolicy(refundPercent);
            b.markRefundDue();
            bookings.save(b);
            if(refundAmount.signum()>0){
                String refundReason = reason == null ? "Booking cancellation" : reason;
                String method=request.refundMethod()==null?"BANK":request.refundMethod().trim().toUpperCase(Locale.ROOT);
                if(!List.of("WALLET","BANK").contains(method))method="BANK";
                BookingRefundEntity refund=new BookingRefundEntity(b.getId(), b.getBookingReference(), b.getCustomerId(),
                        b.getDesignerId(), refundAmount, refundReason, null);
                refund.setPolicy(method,policyReason,designerCompensation);
                refunds.save(refund);
                notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT", "Refund request submitted",
                        "Your ₹" + refundAmount.toPlainString() + " refund for booking " + b.getBookingReference()
                                + " is awaiting processing. Policy: " + policyReason + ".",
                        "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
            }else{
                notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT", "Cancellation — no refund",
                        "No advance refund is available under the cancellation policy for booking " + b.getBookingReference() + ".",
                        "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
            }
        }
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse complete(UserEntity actor, String ref) {
        requireRole(actor, UserRole.DESIGNER); BookingEntity b = designerBookingForUpdate(actor, ref); requireStatus(b, "CONFIRMED");
        change(b, actor, "COMPLETED", "COMPLETED", null, null, false);
        if("PAID".equals(b.getPaymentStatus())&&wallet!=null){
            BigDecimal gross=b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());
            BigDecimal commission=gross.multiply(new BigDecimal("0.12")).setScale(2,RoundingMode.HALF_UP);
            BigDecimal payable=gross.subtract(commission);
            b.setEscrowStatus("RELEASED_TO_ZORWALLET");
            bookings.save(b);
            wallet.credit(b.getDesignerId(),b.getBookingReference(),"ESCROW_RELEASE",payable,
                    "Session completed; ZorWallet credit after 12% platform commission.");
        }
        BigDecimal balanceDue = b.getBalanceAmount().subtract(b.getPaidBalanceAmount()).max(BigDecimal.ZERO);
        if (balanceDue.signum() > 0) {
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT", "Session completed — balance due",
                    "Your session is complete. Pay the remaining balance of ₹" + balanceDue.toPlainString()
                            + " for booking " + b.getBookingReference() + ".",
                    "/customer/checkout?bookingReference=" + b.getBookingReference() + "&stage=BALANCE",
                    b.getBookingReference()));
        }
        return response(b);
    }

    private void change(BookingEntity b, UserEntity actor, String action, String next, String reason, String note, boolean reserved) {
        String previous = b.getStatus(); b.transition(next, reason, note, reserved); bookings.save(b);
        history.save(new BookingHistoryEntity(b.getId(), actor.getId(), role(actor), action, previous, next, reason,
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(), b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
        boolean designerActed = actor.getRoles().contains(UserRole.DESIGNER);
        UUID recipient = designerActed ? b.getCustomerId() : b.getDesignerId();
        String link = designerActed ? "/customer/bookings/" + b.getBookingReference() : "/designer/bookings/" + b.getBookingReference();
        notifications.save(new UserNotificationEntity(recipient, "BOOKING", "Booking " + next.toLowerCase(java.util.Locale.ROOT).replace('_',' '),
                "Booking " + b.getBookingReference() + " is now " + next.toLowerCase(java.util.Locale.ROOT).replace('_',' ') + ".", link, b.getBookingReference()));
    }
    private BookingEntity participantBooking(UserEntity user, String ref) {
        if (!user.getRoles().contains(UserRole.CUSTOMER) && !user.getRoles().contains(UserRole.DESIGNER)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant in this booking.");
        BookingEntity booking = bookings.findByBookingReference(ref).orElseThrow(() -> notFound());
        if (!booking.getCustomerId().equals(user.getId()) && !booking.getDesignerId().equals(user.getId())) throw notFound();
        return booking;
    }
    private BookingEntity participantBookingForUpdate(UserEntity user, String ref) {
        if (!user.getRoles().contains(UserRole.CUSTOMER) && !user.getRoles().contains(UserRole.DESIGNER)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant in this booking.");
        BookingEntity booking = bookings.findByBookingReferenceForUpdate(ref).orElseThrow(() -> notFound());
        if (!booking.getCustomerId().equals(user.getId()) && !booking.getDesignerId().equals(user.getId())) throw notFound();
        return booking;
    }
    private BookingEntity customerBooking(UserEntity u, String ref) { return bookings.findByBookingReferenceAndCustomerId(ref, u.getId()).orElseThrow(() -> notFound()); }
    private BookingEntity designerBooking(UserEntity u, String ref) { return bookings.findByBookingReferenceAndDesignerId(ref, u.getId()).orElseThrow(() -> notFound()); }
    private BookingEntity customerBookingForUpdate(UserEntity u, String ref) { BookingEntity b = bookings.findByBookingReferenceForUpdate(ref).orElseThrow(() -> notFound()); if (!b.getCustomerId().equals(u.getId())) throw notFound(); return b; }
    private BookingEntity designerBookingForUpdate(UserEntity u, String ref) { BookingEntity b = bookings.findByBookingReferenceForUpdate(ref).orElseThrow(() -> notFound()); if (!b.getDesignerId().equals(u.getId())) throw notFound(); return b; }
    private ResponseStatusException notFound() { return new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."); }
    private void requireRole(UserEntity user, UserRole role) { if (user == null || !user.getRoles().contains(role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This action is not available for your account."); }
    private void requireStatus(BookingEntity b, String status) { if (!b.getStatus().equals(status)) conflict("This booking is not in the required state."); }
    private void conflict(String message) { throw new ResponseStatusException(HttpStatus.CONFLICT, message); }
    private UserEntity resolveDesigner(CreateBookingRequest r) {
        UserEntity d = null;
        if (StringUtils.hasText(r.designerId())) { try { d = users.findById(UUID.fromString(r.designerId().trim())).orElse(null); } catch (IllegalArgumentException ignored) {} }
        if (d == null && StringUtils.hasText(r.designerCode())) d = users.findByDesignerCode(r.designerCode().trim()).orElse(null);
        if (d == null || !d.getRoles().contains(UserRole.DESIGNER)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Designer account not found.");
        return d;
    }
    private DesignerServiceEntity resolveService(UUID designerId, CreateBookingRequest r) {
        if (StringUtils.hasText(r.serviceId())) { try { return services.findByIdAndDesignerId(UUID.fromString(r.serviceId().trim()), designerId).filter(DesignerServiceEntity::isActive).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Active service not found for this designer.")); } catch (IllegalArgumentException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid service id."); } }
        if (StringUtils.hasText(r.serviceName())) return services.findByDesignerIdAndNameIgnoreCaseAndActiveTrue(designerId, r.serviceName().trim()).orElse(null);
        return null;
    }
    private LocalTime parseTime(String text) {
        if (!StringUtils.hasText(text)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a booking time.");
        try { return LocalTime.parse(text.trim()); } catch (DateTimeParseException ignored) {}
        try { return LocalTime.parse(text.trim().toUpperCase(Locale.ROOT), DateTimeFormatter.ofPattern("h:mm a", Locale.US)); }
        catch (DateTimeParseException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Time must use HH:mm or h:mm AM/PM format."); }
    }
    public BookingResponse response(BookingEntity b) {
        String status = switch (b.getStatus()) { case "PENDING_APPROVAL" -> "Pending Approval"; case "AWAITING_PAYMENT" -> "Awaiting Payment"; case "ALTERNATIVE_PROPOSED" -> "Alternative Proposed"; default -> title(b.getStatus()); };
        boolean proposed = "ALTERNATIVE_PROPOSED".equals(b.getStatus());
        String paymentStatus = switch (b.getPaymentStatus()) { case "ADVANCE_PAID" -> "Advance Paid (30%)"; case "PAID" -> "Fully Paid"; default -> title(b.getPaymentStatus()); };
        return new BookingResponse(b.getId(), b.getBookingReference(), b.getCustomerId(), b.getDesignerId(), b.getDesignerCode(), b.getCustomerName(), b.getCustomerEmail(), b.getDesignerName(), b.getServiceName(), b.getOccasion(), List.of(b.getServiceName()), date(b.getScheduledDate()), time(b.getStartTime()), time(b.getStartTime()), time(b.getEndTime()), proposed ? date(b.getScheduledDate()) : null, proposed ? time(b.getStartTime()) : null, b.getDurationMinutes() / 60, b.getDurationMinutes(), b.getAgreedAmount(), b.getAdvanceAmount(), b.getBalanceAmount(), b.getPaidAdvanceAmount(), b.getPaidBalanceAmount(), b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount()), b.getMeetingType(), b.getMeetingLocation(), b.getMeetingAddress(), b.getMeetingPoint(), b.getHubKey(), b.getShoppingBudget(), b.getNotes(), status, paymentStatus, b.getDeclineReason(), b.getDesignerNote(), b.isSlotReserved(), b.getCreatedAt(), b.getUpdatedAt());
    }
    private String title(String value) { String[] parts = value.toLowerCase(Locale.ROOT).split("_"); StringBuilder out = new StringBuilder(); for (String p : parts) { if (!out.isEmpty()) out.append(' '); out.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1)); } return out.toString(); }
    private String role(UserEntity u) { return u.getRoles().contains(UserRole.DESIGNER) ? "DESIGNER" : "CUSTOMER"; }
    private String date(LocalDate d) { return d == null ? null : d.toString(); }
    private String time(LocalTime t) { return t == null ? null : t.toString(); }
    private String clean(String v) { return StringUtils.hasText(v) ? v.trim() : null; }
}
