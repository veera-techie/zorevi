package com.zorevi.booking.service;

import com.zorevi.admin.repository.BookingRefundRepository;
import com.zorevi.booking.dto.BookingDtos.*;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.entity.BookingHistoryEntity;
import com.zorevi.booking.repository.BookingHistoryRepository;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.common.util.PublicIdGenerator;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import com.zorevi.dashboard.repository.UserNotificationRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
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
    private final BookingCancellationRefundService cancellationRefundService;
    private final Clock clock;

    @Autowired
    public BookingService(BookingRepository bookings, BookingHistoryRepository history, UserRepository users,
            DesignerProfileRepository profiles, DesignerServiceRepository services,
            DesignerAvailabilityService availability, UserNotificationRepository notifications,
            BookingRefundRepository refunds, BookingCancellationRefundService cancellationRefundService) {
        this(bookings, history, users, profiles, services, availability, notifications, refunds,
                cancellationRefundService, Clock.systemUTC());
    }

    public BookingService(BookingRepository bookings, BookingHistoryRepository history, UserRepository users,
            DesignerProfileRepository profiles, DesignerServiceRepository services,
            DesignerAvailabilityService availability, UserNotificationRepository notifications,
            BookingRefundRepository refunds) {
        this(bookings, history, users, profiles, services, availability, notifications, refunds,
                null, Clock.systemUTC());
    }

    public BookingService(BookingRepository bookings, BookingHistoryRepository history, UserRepository users,
            DesignerProfileRepository profiles, DesignerServiceRepository services,
            DesignerAvailabilityService availability, UserNotificationRepository notifications,
            BookingRefundRepository refunds, BookingCancellationRefundService cancellationRefundService, Clock clock) {
        this.bookings = bookings;
        this.history = history;
        this.users = users;
        this.profiles = profiles;
        this.services = services;
        this.availability = availability;
        this.notifications = notifications;
        this.refunds = refunds;
        this.cancellationRefundService = cancellationRefundService;
        this.clock = clock == null ? Clock.systemUTC() : clock;
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse create(UserEntity customer, CreateBookingRequest request) {
        requireRole(customer, UserRole.CUSTOMER);
        if (!customer.isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before booking.");
        }
        // Lock customer row to serialize concurrent customer slot creation
        users.findByIdForUpdate(customer.getId());

        UUID groupId = null;
        if (StringUtils.hasText(request.bookingGroupId())) {
            try {
                groupId = UUID.fromString(request.bookingGroupId().trim());
            } catch (IllegalArgumentException ignored) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid bookingGroupId.");
            }
        }
        BookingEntity booking = createBookingInternal(customer, request, groupId);
        return response(booking);
    }

    @Transactional(transactionManager = "transactionManager")
    public List<BookingResponse> createGroup(UserEntity customer, CreateGroupBookingRequest request) {
        requireRole(customer, UserRole.CUSTOMER);
        if (!customer.isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before booking.");
        }
        users.findByIdForUpdate(customer.getId());

        LinkedHashSet<String> uniqueIds = new LinkedHashSet<>(request.designerIds());
        UUID groupId = UUID.randomUUID();
        List<BookingResponse> created = new ArrayList<>();
        for (String designerId : uniqueIds) {
            CreateBookingRequest single = new CreateBookingRequest(
                    designerId, null, null, request.serviceName(), request.date(), request.time(),
                    request.occasion(), request.meetingType(), request.hubKey(), request.meetingLocation(),
                    request.meetingAddress(), request.meetingPoint(), request.shoppingBudget(), request.notes(),
                    groupId.toString());
            created.add(response(createBookingInternal(customer, single, groupId)));
        }
        return created;
    }

    private BookingEntity createBookingInternal(UserEntity customer, CreateBookingRequest request, UUID groupId) {
        UserEntity designer = resolveDesigner(request);
        if (designer.getId().equals(customer.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot book a session with yourself.");
        }
        DesignerProfileEntity profile = profiles.findByUserIdForUpdate(designer.getId())
                .filter(DesignerProfileEntity::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Active personal stylist profile not found."));
        LocalTime start = parseTime(request.time());
        DesignerServiceEntity service = resolveService(designer.getId(), request);
        int duration = service == null ? 60 : service.getDurationMinutes();
        if (duration < 1 || duration > 720) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The selected service has an invalid duration.");
        }
        LocalTime end = start.plusMinutes(duration);
        if (!end.isAfter(start)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A session must end on the same day it starts.");
        }
        availability.assertSlotAvailable(designer.getId(), request.date(), start, end, null);
        availability.assertCustomerNoConflict(customer.getId(), request.date(), start, end, null, groupId);

        BigDecimal amount = service == null ? profile.getStartingPrice() : service.getPrice();
        if (amount == null || amount.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The personal stylist has not configured a paid service price.");
        }
        BigDecimal advance = amount.multiply(new BigDecimal("0.30")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal balance = amount.subtract(advance).setScale(2, RoundingMode.HALF_UP);
        String serviceName = service == null
                ? (StringUtils.hasText(request.serviceName()) ? request.serviceName().trim() : "Styling consultation")
                : service.getName();
        String reference = PublicIdGenerator.generateUniqueCode("ZV", bookings::existsByBookingReference);
        BookingEntity booking = new BookingEntity(reference, customer.getId(), designer.getId(),
                service == null ? null : service.getId(),
                customer.getFullName(), customer.getEmail(), profile.getDisplayName(), designer.getDesignerCode(),
                serviceName, clean(request.occasion()), request.date(), start, end, duration, amount, advance, balance,
                request.meetingType().trim(), clean(request.hubKey()), clean(request.meetingLocation()),
                clean(request.meetingAddress()), clean(request.meetingPoint()), clean(request.shoppingBudget()),
                clean(request.notes()));
        booking.setBookingGroupId(groupId);
        booking = bookings.save(booking);
        history.save(new BookingHistoryEntity(booking.getId(), customer.getId(), "CUSTOMER", "REQUEST_SUBMITTED", null,
                booking.getStatus(), null, null, null, null, booking.getScheduledDate(), booking.getStartTime(),
                booking.getEndTime()));
        notifications.save(new UserNotificationEntity(designer.getId(), "BOOKING", "New booking request",
                customer.getFullName() + " requested " + serviceName + ".", "/designer/booking-requests", reference));
        return booking;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<BookingResponse> list(UserEntity user) {
        if (user.getRoles().contains(UserRole.CUSTOMER) || user.getRoles().contains(UserRole.PERSONAL_STYLIST)) {
            java.util.Map<UUID, BookingEntity> combined = new java.util.LinkedHashMap<>();
            if (user.getRoles().contains(UserRole.CUSTOMER)) {
                bookings.findAllByCustomerIdOrderByCreatedAtDesc(user.getId()).forEach(b -> combined.put(b.getId(), b));
            }
            if (user.getRoles().contains(UserRole.PERSONAL_STYLIST)) {
                bookings.findAllByDesignerIdOrderByCreatedAtDesc(user.getId()).forEach(b -> combined.put(b.getId(), b));
            }
            return combined.values().stream()
                    .sorted(java.util.Comparator.comparing(BookingEntity::getCreatedAt).reversed())
                    .map(this::response)
                    .toList();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bookings are available to customer and personal stylist accounts.");
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public BookingResponse get(UserEntity user, String reference) {
        return response(participantBooking(user, reference));
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<HistoryResponse> getHistory(UserEntity user, String reference) {
        BookingEntity booking = participantBooking(user, reference);
        return history.findAllByBookingIdOrderByCreatedAtAsc(booking.getId()).stream()
                .map(h -> new HistoryResponse(h.getId(), h.getActorId(), h.getActorRole(), h.getAction(),
                        h.getPreviousStatus(), h.getNewStatus(), h.getReason(), date(h.getPreviousDate()),
                        time(h.getPreviousStartTime()), time(h.getPreviousEndTime()), date(h.getProposedDate()),
                        time(h.getProposedStartTime()), time(h.getProposedEndTime()), h.getCreatedAt()))
                .toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse accept(UserEntity actor, String ref) {
        requireRole(actor, UserRole.PERSONAL_STYLIST);
        profiles.findByUserIdForUpdate(actor.getId());
        BookingEntity b = designerBookingForUpdate(actor, ref);
        requireStatus(b, "PENDING_APPROVAL");

        if (b.getBookingGroupId() != null) {
            List<BookingEntity> groupRows = bookings.findAllByBookingGroupIdForUpdate(b.getBookingGroupId());
            boolean anotherConfirmed = groupRows.stream()
                    .anyMatch(other -> !other.getId().equals(b.getId()) && "CONFIRMED".equals(other.getStatus()));
            if (anotherConfirmed) {
                conflict("Another stylist has already been confirmed for this booking group.");
            }
        }
        availability.assertSlotAvailable(actor.getId(), b.getScheduledDate(), b.getStartTime(), b.getEndTime(), b.getBookingReference());
        availability.assertCustomerNoConflict(b.getCustomerId(), b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getBookingReference(), b.getBookingGroupId());

        change(b, actor, "ACCEPTED", "AWAITING_PAYMENT", null, null, true);
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse selectFromGroup(UserEntity customer, String reference) {
        requireRole(customer, UserRole.CUSTOMER);
        BookingEntity selected = customerBookingForUpdate(customer, reference);
        if (selected.getBookingGroupId() == null) {
            conflict("This booking is not part of a multi-stylist booking group.");
        }
        if (!List.of("PENDING_APPROVAL", "AWAITING_PAYMENT", "CONFIRMED").contains(selected.getStatus())) {
            conflict("This stylist request can no longer be selected.");
        }
        closeGroupAlternatives(selected, customer);
        return response(selected);
    }

    @Transactional(transactionManager = "transactionManager")
    public void closeGroupAlternatives(BookingEntity selected, UserEntity actor) {
        if (selected.getBookingGroupId() == null) return;
        List<BookingEntity> siblings = bookings.findAllByBookingGroupIdForUpdate(selected.getBookingGroupId());
        for (BookingEntity other : siblings) {
            boolean isSame = other == selected
                    || (selected.getBookingReference() != null && selected.getBookingReference().equals(other.getBookingReference()))
                    || (selected.getId() != null && selected.getId().equals(other.getId()));
            if (isSame) continue;
            if (List.of("CANCELLED", "DECLINED", "COMPLETED").contains(other.getStatus())) continue;
            if ("CONFIRMED".equals(other.getStatus()) || other.getPaidAdvanceAmount().signum() > 0) {
                conflict("Another stylist in this booking group has already been confirmed.");
            }
            String prev = other.getStatus();
            other.applyCancellation("CUSTOMER",
                    "Customer confirmed another personal stylist in booking group (" + selected.getBookingReference() + ")",
                    "GROUP_ALTERNATIVE_CLOSED", BigDecimal.ZERO, "NONE", false);
            bookings.save(other);
            history.save(new BookingHistoryEntity(other.getId(), actor == null ? null : actor.getId(),
                    actor == null ? "SYSTEM" : "CUSTOMER", "GROUP_ALTERNATIVE_CLOSED", prev, other.getStatus(),
                    "Released automatically after customer selected " + selected.getDesignerName(),
                    other.getScheduledDate(), other.getStartTime(), other.getEndTime(),
                    other.getScheduledDate(), other.getStartTime(), other.getEndTime()));
            notifications.save(new UserNotificationEntity(other.getDesignerId(), "BOOKING",
                    "Booking group closed",
                    selected.getCustomerName() + " selected another stylist for this appointment group; slot "
                            + other.getBookingReference() + " has been released.",
                    "/designer/bookings/" + other.getBookingReference(), other.getBookingReference()));
        }
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse decline(UserEntity actor, String ref, DeclineRequest request) {
        requireRole(actor, UserRole.PERSONAL_STYLIST);
        BookingEntity b = designerBookingForUpdate(actor, ref);
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED").contains(b.getStatus())) {
            conflict("This booking can no longer be declined.");
        }
        change(b, actor, "DECLINED", "DECLINED", request.reason().trim(), null, false);
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse propose(UserEntity actor, String ref, ProposeSlotRequest request) {
        requireRole(actor, UserRole.PERSONAL_STYLIST);
        BookingEntity b = designerBookingForUpdate(actor, ref);
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED").contains(b.getStatus())) {
            conflict("This booking can no longer be rescheduled via proposal.");
        }
        profiles.findByUserIdForUpdate(actor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        LocalDate oldDate = b.getScheduledDate();
        LocalTime oldStart = b.getStartTime(), oldEnd = b.getEndTime();
        String oldStatus = b.getStatus();
        LocalTime start = parseTime(request.time()), end = start.plusMinutes(b.getDurationMinutes());
        if (!end.isAfter(start)) {
            conflict("A session must end on the same day it starts.");
        }
        availability.assertSlotAvailable(actor.getId(), request.date(), start, end, ref);
        b.propose(request.date(), start, end, clean(request.note()));
        bookings.save(b);
        history.save(new BookingHistoryEntity(b.getId(), actor.getId(), "PERSONAL_STYLIST", "ALTERNATIVE_PROPOSED", oldStatus,
                b.getStatus(), clean(request.note()), oldDate, oldStart, oldEnd, request.date(), start, end));
        notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                "Alternative time proposed",
                b.getDesignerName() + " proposed " + request.date() + " at " + start + " for " + b.getBookingReference() + ".",
                "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse acceptProposal(UserEntity actor, String ref) {
        requireRole(actor, UserRole.CUSTOMER);
        BookingEntity b = customerBookingForUpdate(actor, ref);
        requireStatus(b, "ALTERNATIVE_PROPOSED");
        availability.assertSlotAvailable(b.getDesignerId(), b.getScheduledDate(), b.getStartTime(), b.getEndTime(), b.getBookingReference());
        availability.assertCustomerNoConflict(b.getCustomerId(), b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getBookingReference(), b.getBookingGroupId());
        change(b, actor, "ALTERNATIVE_ACCEPTED", "AWAITING_PAYMENT", null, null, true);
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse requestReschedule(UserEntity customer, String ref, RescheduleRequest request) {
        requireRole(customer, UserRole.CUSTOMER);
        BookingEntity b = customerBookingForUpdate(customer, ref);
        if (!List.of("AWAITING_PAYMENT", "CONFIRMED").contains(b.getStatus())) {
            conflict("Only awaiting-payment or confirmed bookings can request a reschedule.");
        }
        if ("REQUESTED".equals(b.getRescheduleStatus())) {
            conflict("A reschedule request is already awaiting stylist review.");
        }
        LocalTime newStart = parseTime(request.time());
        LocalTime newEnd = newStart.plusMinutes(b.getDurationMinutes());
        if (!newEnd.isAfter(newStart)) {
            conflict("Rescheduled session must end on the same day it starts.");
        }
        availability.assertSlotAvailable(b.getDesignerId(), request.date(), newStart, newEnd, b.getBookingReference());
        availability.assertCustomerNoConflict(customer.getId(), request.date(), newStart, newEnd,
                b.getBookingReference(), b.getBookingGroupId());

        b.requestReschedule(request.date(), newStart, newEnd, clean(request.note()));
        bookings.save(b);
        history.save(new BookingHistoryEntity(b.getId(), customer.getId(), "CUSTOMER", "RESCHEDULE_REQUESTED",
                b.getStatus(), b.getStatus(), clean(request.note()),
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                request.date(), newStart, newEnd));
        notifications.save(new UserNotificationEntity(b.getDesignerId(), "BOOKING",
                "Reschedule requested",
                b.getCustomerName() + " requested to move booking " + b.getBookingReference()
                        + " to " + request.date() + " at " + newStart + ".",
                "/designer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse decideReschedule(UserEntity designer, String ref, RescheduleDecisionRequest request) {
        requireRole(designer, UserRole.PERSONAL_STYLIST);
        profiles.findByUserIdForUpdate(designer.getId());
        BookingEntity b = designerBookingForUpdate(designer, ref);
        if (!"REQUESTED".equals(b.getRescheduleStatus()) || b.getRescheduleRequestedDate() == null
                || b.getRescheduleRequestedTime() == null || b.getRescheduleRequestedEndTime() == null) {
            conflict("No pending reschedule request exists for this booking.");
        }

        LocalDate oldDate = b.getScheduledDate();
        LocalTime oldStart = b.getStartTime(), oldEnd = b.getEndTime();
        LocalDate reqDate = b.getRescheduleRequestedDate();
        LocalTime reqStart = b.getRescheduleRequestedTime(), reqEnd = b.getRescheduleRequestedEndTime();

        if (request.approve()) {
            availability.assertSlotAvailable(designer.getId(), reqDate, reqStart, reqEnd, b.getBookingReference());
            availability.assertCustomerNoConflict(b.getCustomerId(), reqDate, reqStart, reqEnd,
                    b.getBookingReference(), b.getBookingGroupId());
            b.approveReschedule();
            bookings.save(b);
            history.save(new BookingHistoryEntity(b.getId(), designer.getId(), "PERSONAL_STYLIST", "RESCHEDULE_APPROVED",
                    b.getStatus(), b.getStatus(), clean(request.note()),
                    oldDate, oldStart, oldEnd, reqDate, reqStart, reqEnd));
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                    "Reschedule approved",
                    b.getDesignerName() + " approved rescheduling booking " + b.getBookingReference()
                            + " to " + reqDate + " at " + reqStart + ".",
                    "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        } else {
            b.rejectReschedule(clean(request.note()));
            bookings.save(b);
            history.save(new BookingHistoryEntity(b.getId(), designer.getId(), "PERSONAL_STYLIST", "RESCHEDULE_REJECTED",
                    b.getStatus(), b.getStatus(), clean(request.note()),
                    oldDate, oldStart, oldEnd, reqDate, reqStart, reqEnd));
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "BOOKING",
                    "Reschedule request declined",
                    b.getDesignerName() + " could not accommodate the requested reschedule for "
                            + b.getBookingReference() + ". Your original slot remains intact.",
                    "/customer/bookings/" + b.getBookingReference(), b.getBookingReference()));
        }
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse cancel(UserEntity actor, String ref, CancelRequest request) {
        return cancel(actor, ref, request, null);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse cancel(UserEntity actor, String ref, CancelRequest request, String idempotencyKeyHeader) {
        if (cancellationRefundService != null) {
            BookingEntity updated = cancellationRefundService.cancel(actor, ref, request, idempotencyKeyHeader);
            return response(updated);
        }
        // Fallback path when BookingService is instantiated standalone in unit tests without cancellationRefundService
        BookingEntity b = participantBookingForUpdate(actor, ref);
        if (!List.of("PENDING_APPROVAL", "ALTERNATIVE_PROPOSED", "AWAITING_PAYMENT", "CONFIRMED").contains(b.getStatus())) {
            conflict("This booking can no longer be cancelled.");
        }
        String reason = request == null ? null : clean(request.reason());
        change(b, actor, "CANCELLED", "CANCELLED", reason, null, false);
        BigDecimal paidAmount = b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount());
        if (paidAmount.signum() > 0) {
            b.markRefundDue();
            bookings.save(b);
            String refundReason = reason == null ? "Booking cancellation" : reason;
            refunds.save(new com.zorevi.admin.entity.BookingRefundEntity(b.getId(), b.getBookingReference(),
                    b.getCustomerId(), b.getDesignerId(), paidAmount, refundReason, null));
        }
        return response(b);
    }

    @Transactional(transactionManager = "transactionManager")
    public BookingResponse complete(UserEntity actor, String ref) {
        requireRole(actor, UserRole.PERSONAL_STYLIST);
        BookingEntity b = designerBookingForUpdate(actor, ref);
        requireStatus(b, "CONFIRMED");
        if (List.of("REPORTED", "VERIFIED_CUSTOMER_NO_SHOW", "VERIFIED_STYLIST_NO_SHOW").contains(b.getNoShowStatus())) {
            conflict("Resolve active no-show review before completing this booking.");
        }
        change(b, actor, "COMPLETED", "COMPLETED", null, null, false);
        BigDecimal balanceDue = b.getBalanceAmount().subtract(b.getPaidBalanceAmount()).max(BigDecimal.ZERO);
        if (balanceDue.signum() > 0) {
            notifications.save(new UserNotificationEntity(b.getCustomerId(), "PAYMENT", "Session completed — balance due",
                    "Your session is complete. Pay the remaining balance of ₹" + balanceDue.toPlainString()
                            + " for booking " + b.getBookingReference() + ".",
                    "/customer/checkout?bookingReference=" + b.getBookingReference() + "&stage=BALANCE",
                    b.getBookingReference()));
        } else {
            b.markEscrowReleased();
            bookings.save(b);
        }
        return response(b);
    }

    private void change(BookingEntity b, UserEntity actor, String action, String next, String reason, String note, boolean reserved) {
        String previous = b.getStatus();
        b.transition(next, reason, note, reserved);
        bookings.save(b);
        history.save(new BookingHistoryEntity(b.getId(), actor.getId(), role(actor), action, previous, next, reason,
                b.getScheduledDate(), b.getStartTime(), b.getEndTime(),
                b.getScheduledDate(), b.getStartTime(), b.getEndTime()));
        boolean designerActed = actor.getRoles().contains(UserRole.PERSONAL_STYLIST);
        UUID recipient = designerActed ? b.getCustomerId() : b.getDesignerId();
        String link = designerActed ? "/customer/bookings/" + b.getBookingReference() : "/designer/bookings/" + b.getBookingReference();
        notifications.save(new UserNotificationEntity(recipient, "BOOKING",
                "Booking " + next.toLowerCase(Locale.ROOT).replace('_', ' '),
                "Booking " + b.getBookingReference() + " is now " + next.toLowerCase(Locale.ROOT).replace('_', ' ') + ".",
                link, b.getBookingReference()));
    }

    private BookingEntity participantBooking(UserEntity user, String ref) {
        if (!user.getRoles().contains(UserRole.CUSTOMER)
                && !user.getRoles().contains(UserRole.PERSONAL_STYLIST)
                && !user.getRoles().contains(UserRole.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant in this booking.");
        }
        BookingEntity booking = bookings.findByBookingReference(ref).orElseThrow(this::notFound);
        if (!user.getRoles().contains(UserRole.ADMIN)
                && !booking.getCustomerId().equals(user.getId())
                && !booking.getDesignerId().equals(user.getId())) {
            throw notFound();
        }
        return booking;
    }

    private BookingEntity participantBookingForUpdate(UserEntity user, String ref) {
        if (!user.getRoles().contains(UserRole.CUSTOMER)
                && !user.getRoles().contains(UserRole.PERSONAL_STYLIST)
                && !user.getRoles().contains(UserRole.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a participant in this booking.");
        }
        BookingEntity booking = bookings.findByBookingReferenceForUpdate(ref).orElseThrow(this::notFound);
        if (!user.getRoles().contains(UserRole.ADMIN)
                && !booking.getCustomerId().equals(user.getId())
                && !booking.getDesignerId().equals(user.getId())) {
            throw notFound();
        }
        return booking;
    }

    private BookingEntity customerBookingForUpdate(UserEntity u, String ref) {
        BookingEntity b = bookings.findByBookingReferenceForUpdate(ref).orElseThrow(this::notFound);
        if (!b.getCustomerId().equals(u.getId())) throw notFound();
        return b;
    }

    private BookingEntity designerBookingForUpdate(UserEntity u, String ref) {
        BookingEntity b = bookings.findByBookingReferenceForUpdate(ref).orElseThrow(this::notFound);
        if (!b.getDesignerId().equals(u.getId())) throw notFound();
        return b;
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found.");
    }

    private void requireRole(UserEntity user, UserRole role) {
        if (user == null || !user.getRoles().contains(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This action is not available for your account.");
        }
    }

    private void requireStatus(BookingEntity b, String status) {
        if (!b.getStatus().equals(status)) conflict("This booking is not in the required state.");
    }

    private void conflict(String message) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private UserEntity resolveDesigner(CreateBookingRequest r) {
        UserEntity d = null;
        if (StringUtils.hasText(r.designerId())) {
            try { d = users.findById(UUID.fromString(r.designerId().trim())).orElse(null); } catch (IllegalArgumentException ignored) {}
        }
        if (d == null && StringUtils.hasText(r.designerCode())) {
            d = users.findByDesignerCode(r.designerCode().trim()).orElse(null);
        }
        if (d == null || !d.getRoles().contains(UserRole.PERSONAL_STYLIST)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist account not found.");
        }
        return d;
    }

    private DesignerServiceEntity resolveService(UUID designerId, CreateBookingRequest r) {
        if (StringUtils.hasText(r.serviceId())) {
            try {
                return services.findByIdAndDesignerId(UUID.fromString(r.serviceId().trim()), designerId)
                        .filter(DesignerServiceEntity::isActive)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Active service not found for this personal stylist."));
            } catch (IllegalArgumentException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid service id.");
            }
        }
        if (StringUtils.hasText(r.serviceName())) {
            return services.findByDesignerIdAndNameIgnoreCaseAndActiveTrue(designerId, r.serviceName().trim()).orElse(null);
        }
        return null;
    }

    private LocalTime parseTime(String text) {
        if (!StringUtils.hasText(text)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a booking time.");
        try { return LocalTime.parse(text.trim()); } catch (DateTimeParseException ignored) {}
        try { return LocalTime.parse(text.trim().toUpperCase(Locale.ROOT), DateTimeFormatter.ofPattern("h:mm a", Locale.US)); }
        catch (DateTimeParseException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Time must use HH:mm or h:mm AM/PM format.");
        }
    }

    public BookingResponse response(BookingEntity b) {
        Instant now = clock.instant();
        boolean withinGrace = b.getAdvancePaidAt() != null
                && b.getCancellationGraceDeadline() != null
                && !now.isAfter(b.getCancellationGraceDeadline())
                && b.getPaidAdvanceAmount().signum() > 0
                && List.of("CONFIRMED", "AWAITING_PAYMENT").contains(b.getStatus());
        long graceRemaining = withinGrace
                ? Math.max(0L, Duration.between(now, b.getCancellationGraceDeadline()).getSeconds())
                : 0L;

        String status = switch (b.getStatus()) {
            case "PENDING_APPROVAL" -> "Pending Approval";
            case "AWAITING_PAYMENT" -> "Awaiting Payment";
            case "ALTERNATIVE_PROPOSED" -> "Alternative Proposed";
            default -> title(b.getStatus());
        };
        boolean proposed = "ALTERNATIVE_PROPOSED".equals(b.getStatus());
        String paymentStatus = switch (b.getPaymentStatus()) {
            case "ADVANCE_PAID" -> "Advance Paid (30%)";
            case "PAID" -> "Fully Paid";
            default -> title(b.getPaymentStatus());
        };

        return new BookingResponse(
                b.getId(), b.getBookingReference(), b.getCustomerId(), b.getDesignerId(), b.getDesignerCode(),
                b.getCustomerName(), b.getCustomerEmail(), b.getDesignerName(), b.getServiceName(), b.getOccasion(),
                List.of(b.getServiceName()), date(b.getScheduledDate()), time(b.getStartTime()), time(b.getStartTime()),
                time(b.getEndTime()), proposed ? date(b.getScheduledDate()) : null,
                proposed ? time(b.getStartTime()) : null, b.getDurationMinutes() / 60, b.getDurationMinutes(),
                b.getAgreedAmount(), b.getAdvanceAmount(), b.getBalanceAmount(), b.getPaidAdvanceAmount(),
                b.getPaidBalanceAmount(), b.getPaidAdvanceAmount().add(b.getPaidBalanceAmount()), b.getMeetingType(),
                b.getMeetingLocation(), b.getMeetingAddress(), b.getMeetingPoint(), b.getHubKey(), b.getShoppingBudget(),
                b.getNotes(), status, paymentStatus, b.getDeclineReason(), b.getDesignerNote(), b.isSlotReserved(),
                b.getCreatedAt(), b.getUpdatedAt(), b.getBookingGroupId(), b.getAdvancePaidAt(),
                b.getCancellationGraceDeadline(), withinGrace, graceRemaining, b.getCancelledAt(),
                b.getCancellationType(), b.getCancellationReason(), b.getRefundStatus(), b.getRescheduleStatus(),
                date(b.getRescheduleRequestedDate()), time(b.getRescheduleRequestedTime()), b.getRescheduleNote(),
                b.isFreeRescheduleUsed(), b.getCheckedInAt(), b.getNoShowReportedAt(), b.getNoShowGraceDeadline(),
                b.getNoShowStatus(), b.isReassignmentOffered(), b.getReassignedFromReference(),
                b.getReservationExpiresAt(), b.getCancellationPolicyPercent(), b.getEscrowStatus(), now);
    }

    private String title(String value) {
        if (value == null || value.isBlank()) return "";
        String[] parts = value.toLowerCase(Locale.ROOT).split("_");
        StringBuilder out = new StringBuilder();
        for (String p : parts) {
            if (p.isEmpty()) continue;
            if (!out.isEmpty()) out.append(' ');
            out.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1));
        }
        return out.toString();
    }

    private String role(UserEntity u) { return u.getRoles().contains(UserRole.PERSONAL_STYLIST) ? "PERSONAL_STYLIST" : "CUSTOMER"; }
    private String date(LocalDate d) { return d == null ? null : d.toString(); }
    private String time(LocalTime t) { return t == null ? null : t.toString(); }
    private String clean(String v) { return StringUtils.hasText(v) ? v.trim() : null; }
}
