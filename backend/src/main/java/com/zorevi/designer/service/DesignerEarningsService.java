package com.zorevi.designer.service;

import com.zorevi.admin.dto.AdminOperationDtos.PayoutItem;
import com.zorevi.admin.dto.AdminOperationDtos.RefundItem;
import com.zorevi.admin.entity.BookingRefundEntity;
import com.zorevi.admin.entity.DesignerPayoutEntity;
import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.admin.repository.DesignerPayoutRepository;
import com.zorevi.admin.service.AdminOperationsService;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DesignerEarningsService {
    private static final String DEMO_PAYOUT_NOTICE = "SIMULATED PAYOUTS ONLY – NO REAL MONEY IS TRANSFERRED";

    private final BookingRepository bookings;
    private final DesignerPayoutRepository payouts;
    private final BookingRefundRepository refunds;
    private final PlatformAdminSettingService settings;
    private final AdminOperationsService adminOperations;

    public DesignerEarningsService(
            BookingRepository bookings,
            DesignerPayoutRepository payouts,
            BookingRefundRepository refunds,
            PlatformAdminSettingService settings,
            AdminOperationsService adminOperations) {
        this.bookings = bookings;
        this.payouts = payouts;
        this.refunds = refunds;
        this.settings = settings;
        this.adminOperations = adminOperations;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public EarningsSummaryResponse getSummary(UserEntity designer) {
        if (designer == null || !designer.getRoles().contains(UserRole.PERSONAL_STYLIST)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Stylist account access is required.");
        }

        BigDecimal commissionRatePercent = settings.getStandardCommissionRatePercent();
        List<BookingEntity> allDesignerBookings = bookings.findAllByDesignerIdOrderByCreatedAtDesc(designer.getId());
        List<DesignerPayoutEntity> designerPayouts = payouts.findAllByDesignerIdOrderByCreatedAtDesc(designer.getId());
        Set<String> paidOutRefs = designerPayouts.stream()
                .filter(p -> !"REJECTED".equals(p.getStatus()))
                .map(DesignerPayoutEntity::getBookingReference)
                .collect(Collectors.toSet());

        int totalCompleted = 0;
        BigDecimal grossEligible = BigDecimal.ZERO;
        BigDecimal pendingEarnings = BigDecimal.ZERO;
        BigDecimal availableEarnings = BigDecimal.ZERO;
        BigDecimal heldEarnings = BigDecimal.ZERO;
        List<EligiblePayoutBooking> eligibleForPayout = new java.util.ArrayList<>();

        for (BookingEntity b : allDesignerBookings) {
            BigDecimal paid = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());
            List<BookingRefundEntity> bookingRefunds = refunds.findAllByBookingId(b.getId());
            boolean hasOpenRefund = bookingRefunds.stream().anyMatch(r -> !"REJECTED".equals(r.getStatus()));
            boolean hasDisputeHold = List.of("REPORTED", "VERIFIED_CUSTOMER_NO_SHOW", "VERIFIED_STYLIST_NO_SHOW")
                    .contains(b.getNoShowStatus()) || "REFUND_DUE".equals(b.getPaymentStatus());

            if ("COMPLETED".equals(b.getStatus()) && "PAID".equals(b.getPaymentStatus())) {
                totalCompleted++;
                grossEligible = grossEligible.add(paid);
                BigDecimal commission = paid.multiply(commissionRatePercent)
                        .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                BigDecimal net = paid.subtract(commission);

                if (hasOpenRefund || hasDisputeHold) {
                    heldEarnings = heldEarnings.add(net);
                } else if (!paidOutRefs.contains(b.getBookingReference())) {
                    availableEarnings = availableEarnings.add(net);
                    eligibleForPayout.add(new EligiblePayoutBooking(
                            b.getBookingReference(), b.getCustomerName(), b.getScheduledDate().toString(),
                            paid, commission, net));
                }
            } else if ("COMPLETED".equals(b.getStatus()) && !"PAID".equals(b.getPaymentStatus())) {
                // Service completed, waiting on 70% balance collection
                BigDecimal commission = paid.multiply(commissionRatePercent)
                        .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                pendingEarnings = pendingEarnings.add(paid.subtract(commission));
            } else if ("CONFIRMED".equals(b.getStatus()) && paid.signum() > 0) {
                BigDecimal commission = paid.multiply(commissionRatePercent)
                        .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                if (hasDisputeHold) {
                    heldEarnings = heldEarnings.add(paid.subtract(commission));
                } else {
                    pendingEarnings = pendingEarnings.add(paid.subtract(commission));
                }
            }
        }

        // Include requested payouts as pending settlement
        for (DesignerPayoutEntity p : designerPayouts) {
            if ("REQUESTED".equals(p.getStatus()) || "APPROVED".equals(p.getStatus())) {
                pendingEarnings = pendingEarnings.add(p.getNetAmount());
            }
        }

        BigDecimal zoreviCommission = grossEligible.multiply(commissionRatePercent)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal netEarnings = grossEligible.subtract(zoreviCommission);

        List<PayoutItem> payoutItems = designerPayouts.stream().map(adminOperations::payoutItem).toList();
        List<RefundItem> adjustmentItems = allDesignerBookings.stream()
                .flatMap(b -> refunds.findAllByBookingId(b.getId()).stream())
                .map(adminOperations::refundItem)
                .toList();

        return new EarningsSummaryResponse(
                DEMO_PAYOUT_NOTICE,
                totalCompleted,
                grossEligible.setScale(2, RoundingMode.HALF_UP),
                commissionRatePercent,
                zoreviCommission.setScale(2, RoundingMode.HALF_UP),
                netEarnings.setScale(2, RoundingMode.HALF_UP),
                pendingEarnings.setScale(2, RoundingMode.HALF_UP),
                availableEarnings.setScale(2, RoundingMode.HALF_UP),
                heldEarnings.setScale(2, RoundingMode.HALF_UP),
                eligibleForPayout,
                payoutItems,
                adjustmentItems);
    }

    public record EligiblePayoutBooking(
            String bookingReference,
            String customerName,
            String date,
            BigDecimal grossAmount,
            BigDecimal commissionAmount,
            BigDecimal netAmount) {}

    public record EarningsSummaryResponse(
            String notice,
            int totalCompletedBookings,
            BigDecimal grossServiceEarnings,
            BigDecimal commissionRatePercent,
            BigDecimal zoreviCommissionAmount,
            BigDecimal netStylistEarnings,
            BigDecimal pendingEarnings,
            BigDecimal availableEarnings,
            BigDecimal heldEarnings,
            List<EligiblePayoutBooking> eligibleBookingsForPayout,
            List<PayoutItem> payoutHistory,
            List<RefundItem> adjustments) {}
}
