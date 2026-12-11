package com.zorevi.admin.service;

import com.zorevi.admin.dto.AdminOperationDtos.*;
import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.entity.DesignerPayoutEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.repository.DesignerPayoutRepository;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.payment.repository.BookingPaymentAttemptRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import com.zorevi.wallet.service.ZorWalletService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminOperationsService {
    private final BookingRepository bookings;
    private final BookingPaymentAttemptRepository paymentAttempts;
    private final UserRepository users;
    private final BookingRefundRepository refunds;
    private final DesignerPayoutRepository payouts;
    private final AdminActionAuditService audit;
    private final UserNotificationRepository notifications;
    private final ZorWalletService wallet;

    public AdminOperationsService(BookingRepository bookings, BookingPaymentAttemptRepository paymentAttempts,
            UserRepository users, BookingRefundRepository refunds, DesignerPayoutRepository payouts,
            AdminActionAuditService audit, UserNotificationRepository notifications, ZorWalletService wallet) {
        this.bookings=bookings; this.paymentAttempts=paymentAttempts; this.users=users; this.refunds=refunds;
        this.payouts=payouts; this.audit=audit; this.notifications=notifications; this.wallet=wallet;
    }

    @Transactional(transactionManager="transactionManager")
    public void setAccountEnabled(UserEntity admin, UUID id, AccountStatusRequest request) {
        requireAdmin(admin);
        UserEntity target=users.findById(id).orElseThrow(this::notFound);
        if (target.getRoles().contains(UserRole.ADMIN)) conflict("Admin accounts cannot be suspended through this endpoint.");
        if (target.getId().equals(admin.getId()) && Boolean.FALSE.equals(request.enabled())) conflict("You cannot suspend your own account.");
        if (!target.getRoles().contains(UserRole.CUSTOMER) && !target.getRoles().contains(UserRole.DESIGNER)) bad("Only customer or designer accounts can be suspended here.");
        target.setEnabled(request.enabled(), java.time.Instant.now()); users.save(target);
        audit.record(admin, request.enabled()?"ACCOUNT_REACTIVATED":"ACCOUNT_SUSPENDED", "USER", id.toString(), Map.of("reason", safe(request.reason()), "roles", target.getRoles().toString()));
    }

    @Transactional(readOnly=true,transactionManager="transactionManager")
    public RecordPage<RefundItem> listRefunds(UserEntity admin,String status,String search,int page,int size) { requireAdmin(admin); List<RefundItem> rows=refunds.findAllByOrderByCreatedAtDesc().stream().map(this::refundItem).filter(r->statusMatches(status,r.status())).filter(r->contains(search,r.bookingReference(),r.customerName(),r.reason(),r.id().toString())).toList(); return recordPage(rows,page,size); }
    @Transactional(transactionManager="transactionManager")
    public RefundItem createRefund(UserEntity admin, RefundCreateRequest request) {
        requireAdmin(admin);
        BookingEntity booking=bookings.findByBookingReferenceForUpdate(request.bookingReference().trim()).orElseThrow(this::notFound);
        if (!("CANCELLED".equals(booking.getStatus()) || "REFUND_DUE".equals(booking.getPaymentStatus()))) conflict("Refunds can only be opened for cancelled bookings or verified payments requiring refund reconciliation.");
        BigDecimal paid=booking.getPaidAdvanceAmount().add(booking.getPaidBalanceAmount());
        if (paid.signum()<=0) conflict("This booking has no verified payment to refund.");
        BigDecimal reserved=refunds.findAllByBookingId(booking.getId()).stream().filter(r->!"REJECTED".equals(r.getStatus())).map(BookingRefundEntity::getAmount).reduce(BigDecimal.ZERO,BigDecimal::add);
        BigDecimal available=paid.subtract(reserved);
        if (request.amount().signum()<=0 || request.amount().compareTo(available)>0) conflict("Refund amount exceeds the remaining verified amount available for this booking.");
        BookingRefundEntity saved=refunds.save(new BookingRefundEntity(booking.getId(),booking.getBookingReference(),booking.getCustomerId(),booking.getDesignerId(),request.amount(),request.reason().trim(),admin.getId()));
        notifications.save(new UserNotificationEntity(booking.getCustomerId(),"PAYMENT","Refund request submitted",
                "A refund request for ₹" + saved.getAmount().toPlainString() + " for booking " + booking.getBookingReference() + " is awaiting admin review.",
                "/customer/bookings/" + booking.getBookingReference(),booking.getBookingReference()));
        audit.record(admin,"REFUND_REQUESTED","REFUND",saved.getId().toString(),Map.of("bookingReference",booking.getBookingReference(),"amount",saved.getAmount(),"reason",saved.getReason()));
        return refundItem(saved);
    }
    @Transactional(transactionManager="transactionManager")
    public RefundItem updateRefund(UserEntity admin, UUID id, MoneyActionRequest request) {
        requireAdmin(admin); BookingRefundEntity r=refunds.findByIdForUpdate(id).orElseThrow(this::notFound); String action=upper(request.action());
        switch(action){case "APPROVE" -> {if(!"REQUESTED".equals(r.getStatus()))conflict("Only requested refunds can be approved.");r.decide(admin.getId(),true);}
            case "REJECT" -> {if(!List.of("REQUESTED","APPROVED").contains(r.getStatus()))conflict("This refund can no longer be rejected.");r.decide(admin.getId(),false);}
            case "MARK_PAID" -> {if(!"APPROVED".equals(r.getStatus()))conflict("Only approved refunds can be marked paid.");String ref=requiredReference(request.providerReference());r.markPaid(admin.getId(),ref);}
            default -> bad("Refund action must be APPROVE, REJECT, or MARK_PAID.");}
        BookingRefundEntity saved=refunds.save(r);
        String customerMessage = switch (action) {
            case "APPROVE" -> "Your refund request for booking " + r.getBookingReference() + " was approved and is being processed.";
            case "REJECT" -> "Your refund request for booking " + r.getBookingReference() + " was not approved. Contact support if you need help.";
            default -> "Your refund of ₹" + r.getAmount().toPlainString() + " for booking " + r.getBookingReference()
                    + " was recorded as paid. Transaction reference: " + r.getProviderReference() + ".";
        };
        if ("MARK_PAID".equals(action)) {
            BookingEntity booking=bookings.findByBookingReferenceForUpdate(r.getBookingReference()).orElseThrow(this::notFound);
            if ("WALLET".equalsIgnoreCase(r.getRefundMethod())) {
                wallet.credit(r.getCustomerId(),r.getBookingReference(),"REFUND",r.getAmount(),"ZorWallet refund for booking "+r.getBookingReference());
            }
            BigDecimal paidRefunds=refunds.findAllByBookingId(booking.getId()).stream()
                    .filter(refund->"PAID".equals(refund.getStatus())).map(BookingRefundEntity::getAmount)
                    .reduce(BigDecimal.ZERO,BigDecimal::add);
            BigDecimal verifiedPayments=booking.getPaidAdvanceAmount().add(booking.getPaidBalanceAmount());
            booking.markRefundCompleted(paidRefunds.compareTo(verifiedPayments)>=0);
            bookings.save(booking);
        }
        notifications.save(new UserNotificationEntity(r.getCustomerId(),"PAYMENT","Refund " + r.getStatus().toLowerCase(Locale.ROOT),
                customerMessage,"/customer/bookings/" + r.getBookingReference(),r.getBookingReference()));
        audit.record(admin,"REFUND_"+action,"REFUND",id.toString(),Map.of("bookingReference",r.getBookingReference(),"amount",r.getAmount(),"providerReference",safe(request.providerReference())));return refundItem(saved);
    }

    @Transactional(readOnly=true,transactionManager="transactionManager")
    public RecordPage<PayoutItem> listPayouts(UserEntity admin,String status,String search,int page,int size){requireAdmin(admin);List<PayoutItem> rows=payouts.findAllByOrderByCreatedAtDesc().stream().map(this::payoutItem).filter(p->statusMatches(status,p.status())).filter(p->contains(search,p.bookingReference(),p.designerName(),p.id().toString())).toList();return recordPage(rows,page,size);}
    @Transactional(transactionManager="transactionManager")
    public PayoutItem requestPayout(UserEntity designer,String bookingReference,PayoutDetailsRequest details){
        if(designer==null||!designer.getRoles().contains(UserRole.DESIGNER))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"A designer account is required.");
        BookingEntity booking=bookings.findByBookingReferenceForUpdate(bookingReference.trim()).orElseThrow(this::notFound);
        if(!booking.getDesignerId().equals(designer.getId()))throw notFound();
        if(!"COMPLETED".equals(booking.getStatus())||!"PAID".equals(booking.getPaymentStatus()))conflict("Payout is available after session completion and full verified payment.");
        if(payouts.findByBookingId(booking.getId()).isPresent())conflict("A payout request already exists for this booking.");
        if(refunds.findAllByBookingId(booking.getId()).stream().anyMatch(r->!"REJECTED".equals(r.getStatus())))conflict("Resolve refund records before requesting payout.");
        BigDecimal gross=booking.getPaidAdvanceAmount().add(booking.getPaidBalanceAmount());
        if(gross.signum()<=0)conflict("No verified payment is available for payout.");
        BigDecimal commission=gross.multiply(new BigDecimal("0.12")).setScale(2,java.math.RoundingMode.HALF_UP);
        DesignerPayoutEntity payout=payouts.save(new DesignerPayoutEntity(booking.getId(),booking.getBookingReference(),designer.getId(),gross,commission,null));
        String method=details.payoutMethod().trim().toUpperCase(Locale.ROOT);
        if("UPI".equals(method)){
            if(!StringUtils.hasText(details.upiId()))bad("UPI ID is required for UPI payout.");
        }else if("BANK".equals(method)){
            if(!StringUtils.hasText(details.bankAccountNumber())||!StringUtils.hasText(details.ifscCode()))bad("Account number and IFSC code are required for bank payout.");
        }else bad("Payout method must be UPI or BANK.");
        payout.setPayoutDetails(method,details.accountHolderName().trim(),details.upiId(),details.bankAccountNumber(),details.ifscCode(),details.bankName());
        payouts.save(payout);
        notifications.save(new UserNotificationEntity(designer.getId(),"PAYMENT","Payout request submitted","Payout request for booking "+booking.getBookingReference()+" is awaiting admin approval.","/designer/earnings",booking.getBookingReference()));
        return payoutItem(payout);
    }
    @Transactional(transactionManager="transactionManager")
    public PayoutItem createPayout(UserEntity admin,PayoutCreateRequest request){
        requireAdmin(admin);BookingEntity b=bookings.findByBookingReferenceForUpdate(request.bookingReference().trim()).orElseThrow(this::notFound);
        if(!"COMPLETED".equals(b.getStatus())||!"PAID".equals(b.getPaymentStatus()))conflict("A payout requires a completed booking with verified full payment.");
        if(payouts.findByBookingId(b.getId()).isPresent())conflict("A payout record already exists for this booking.");
        if(refunds.findAllByBookingId(b.getId()).stream().anyMatch(r->!"REJECTED".equals(r.getStatus())))conflict("Resolve refund records before creating a payout.");
        BigDecimal gross=b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount()), commission=request.commissionAmount();
        if(gross.signum()<=0||commission.signum()<0||commission.compareTo(gross)>=0)bad("Commission must be nonnegative and less than the verified payment total.");
        DesignerPayoutEntity p=payouts.save(new DesignerPayoutEntity(b.getId(),b.getBookingReference(),b.getDesignerId(),gross,commission,admin.getId()));
        audit.record(admin,"PAYOUT_REQUESTED","PAYOUT",p.getId().toString(),Map.of("bookingReference",b.getBookingReference(),"gross",gross,"commission",commission,"net",p.getNetAmount()));return payoutItem(p);
    }
    @Transactional(transactionManager="transactionManager")
    public PayoutItem updatePayout(UserEntity admin,UUID id,MoneyActionRequest request){
        requireAdmin(admin);DesignerPayoutEntity p=payouts.findByIdForUpdate(id).orElseThrow(this::notFound);String action=upper(request.action());
        switch(action){case "APPROVE"->{if(!"REQUESTED".equals(p.getStatus()))conflict("Only requested payouts can be approved.");p.decide(admin.getId(),true);}
            case "REJECT"->{if(!List.of("REQUESTED","APPROVED").contains(p.getStatus()))conflict("This payout can no longer be rejected.");p.decide(admin.getId(),false);}
            case "MARK_PAID"->{if(!"APPROVED".equals(p.getStatus()))conflict("Only approved payouts can be marked paid.");p.markPaid(admin.getId(),requiredReference(request.providerReference()));wallet.debit(p.getDesignerId(),p.getBookingReference(),p.getNetAmount(),"Designer payout paid: "+p.getBookingReference());}
            default -> bad("Payout action must be APPROVE, REJECT, or MARK_PAID.");}
        payouts.save(p);audit.record(admin,"PAYOUT_"+action,"PAYOUT",id.toString(),Map.of("bookingReference",p.getBookingReference(),"net",p.getNetAmount(),"providerReference",safe(request.providerReference())));return payoutItem(p);
    }

    @Transactional(transactionManager="transactionManager")
    public String export(UserEntity admin,String report){
        requireAdmin(admin);String kind=upper(report);StringBuilder out=new StringBuilder();
        switch(kind){
            case "BOOKINGS"->{out.append("booking_reference,customer,designer,service,status,payment_status,amount,paid_advance,paid_balance,created_at\r\n");for(var b:bookings.findAll())row(out,b.getBookingReference(),b.getCustomerName(),b.getDesignerName(),b.getServiceName(),b.getStatus(),b.getPaymentStatus(),b.getAgreedAmount(),b.getPaidAdvanceAmount(),b.getPaidBalanceAmount(),b.getCreatedAt());}
            case "PAYMENTS"->{out.append("id,booking_reference,stage,provider,status,amount,created_at\r\n");for(var p:paymentAttempts.findAll())row(out,p.getId(),p.getBookingReference(),p.getPaymentStage(),p.getProvider(),p.getStatus(),p.getAmount(),p.getCreatedAt());}
            case "REFUNDS"->{out.append("id,booking_reference,amount,reason,status,provider_reference,created_at,updated_at\r\n");for(var r:refunds.findAllByOrderByCreatedAtDesc())row(out,r.getId(),r.getBookingReference(),r.getAmount(),r.getReason(),r.getStatus(),r.getProviderReference(),r.getCreatedAt(),r.getUpdatedAt());}
            case "PAYOUTS"->{out.append("id,booking_reference,designer_id,gross,commission,net,status,provider_reference,created_at,updated_at\r\n");for(var p:payouts.findAllByOrderByCreatedAtDesc())row(out,p.getId(),p.getBookingReference(),p.getDesignerId(),p.getGrossAmount(),p.getCommissionAmount(),p.getNetAmount(),p.getStatus(),p.getProviderReference(),p.getCreatedAt(),p.getUpdatedAt());}
            case "ACCOUNTS"->{out.append("id,name,email,roles,enabled,created_at\r\n");for(var u:users.findAll())row(out,u.getId(),u.getFullName(),u.getEmail(),u.getRoles(),u.isEnabled(),u.getCreatedAt());}
            default -> bad("Report must be BOOKINGS, PAYMENTS, REFUNDS, PAYOUTS, or ACCOUNTS.");
        }
        audit.record(admin,"REPORT_EXPORTED",kind,"CSV",Map.of("rowCount",Math.max(0,out.toString().split("\\r\\n").length-1)));return out.toString();
    }
    private RefundItem refundItem(BookingRefundEntity r){UserEntity c=users.findById(r.getCustomerId()).orElse(null),d=users.findById(r.getDesignerId()).orElse(null);return new RefundItem(r.getId(),r.getBookingReference(),r.getCustomerId(),c==null?"Unknown":c.getFullName(),r.getDesignerId(),d==null?"Unknown":d.getFullName(),r.getAmount(),r.getReason(),r.getStatus(),r.getProviderReference(),r.getRefundMethod(),r.getPolicyReason(),r.getDesignerCompensation(),r.getCreatedAt(),r.getUpdatedAt());}
    private PayoutItem payoutItem(DesignerPayoutEntity p){UserEntity d=users.findById(p.getDesignerId()).orElse(null);return new PayoutItem(p.getId(),p.getBookingReference(),p.getDesignerId(),d==null?"Unknown":d.getFullName(),p.getGrossAmount(),p.getCommissionAmount(),p.getNetAmount(),p.getStatus(),p.getProviderReference(),p.getPayoutMethod(),p.getAccountHolderName(),p.getUpiId(),p.getBankAccountNumber(),p.getIfscCode(),p.getBankName(),p.getCreatedAt(),p.getUpdatedAt());}
    private void row(StringBuilder out,Object...values){for(int i=0;i<values.length;i++){if(i>0)out.append(',');String v=values[i]==null?"":String.valueOf(values[i]);out.append('"').append(v.replace("\"","\"\"")).append('"');}out.append("\r\n");}
    private String upper(String s){return s==null?"":s.trim().toUpperCase(Locale.ROOT);}
    private String requiredReference(String s){if(!StringUtils.hasText(s)||s.trim().length()>180)bad("A valid external provider reference is required to confirm money movement.");return s.trim();}
    private String safe(String s){return StringUtils.hasText(s)?s.trim():"";}
    private boolean contains(String query,String...values){if(!StringUtils.hasText(query))return true;String q=query.trim().toLowerCase(Locale.ROOT);return java.util.Arrays.stream(values).filter(java.util.Objects::nonNull).anyMatch(v->v.toLowerCase(Locale.ROOT).contains(q));}
    private boolean statusMatches(String requested,String actual){if(!StringUtils.hasText(requested)||"ALL".equalsIgnoreCase(requested))return true;String want=requested.trim().toUpperCase(Locale.ROOT);if("PENDING".equals(want))want="REQUESTED";if("PROCESSED".equals(want))want="PAID";return want.equals(actual);}
    private <T> RecordPage<T> recordPage(List<T> rows,int page,int size){int safePage=Math.max(0,page),safeSize=Math.max(1,Math.min(size,100)),from=Math.min(rows.size(),safePage*safeSize),to=Math.min(rows.size(),from+safeSize);return new RecordPage<>(rows.subList(from,to),safePage,safeSize,rows.size(),(rows.size()+safeSize-1)/safeSize);}
    private void requireAdmin(UserEntity u){if(u==null||!u.getRoles().contains(UserRole.ADMIN))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Admin access is required.");}
    private void bad(String s){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,s);} private void conflict(String s){throw new ResponseStatusException(HttpStatus.CONFLICT,s);} private ResponseStatusException notFound(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Admin record not found.");}
}
