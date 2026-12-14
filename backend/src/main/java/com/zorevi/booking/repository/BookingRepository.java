package com.zorevi.booking.repository;

import com.zorevi.booking.entity.BookingEntity;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<BookingEntity, UUID> {
    long countByStatus(String status);

    @Query("select coalesce(sum(b.paidAdvanceAmount + b.paidBalanceAmount), 0) from BookingEntity b")
    java.math.BigDecimal sumVerifiedPaidAmounts();

    List<BookingEntity> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    List<BookingEntity> findAllByDesignerIdOrderByCreatedAtDesc(UUID designerId);

    List<BookingEntity> findAllByDesignerIdAndScheduledDateAndSlotReservedTrue(UUID designerId, LocalDate date);

    List<BookingEntity> findAllByCustomerIdAndScheduledDateAndSlotReservedTrue(UUID customerId, LocalDate date);

    List<BookingEntity> findAllByBookingGroupIdOrderByCreatedAtAsc(UUID bookingGroupId);

    List<BookingEntity> findAllByStatusInAndReservationExpiresAtBefore(Collection<String> statuses, Instant now);

    List<BookingEntity> findAllByGraceCancellationEligibleTrueOrderByCreatedAtDesc();

    List<BookingEntity> findAllByNoShowStatusInOrderByUpdatedAtDesc(Collection<String> noShowStatuses);

    List<BookingEntity> findAllByRescheduleStatusOrderByUpdatedAtDesc(String rescheduleStatus);

    Optional<BookingEntity> findByBookingReference(String reference);

    boolean existsByBookingReference(String bookingReference);

    Optional<BookingEntity> findByBookingReferenceAndCustomerId(String reference, UUID customerId);

    Optional<BookingEntity> findByBookingReferenceAndDesignerId(String reference, UUID designerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select booking from BookingEntity booking where booking.bookingReference = :reference")
    Optional<BookingEntity> findByBookingReferenceForUpdate(@Param("reference") String reference);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select booking from BookingEntity booking where booking.bookingGroupId = :groupId")
    List<BookingEntity> findAllByBookingGroupIdForUpdate(@Param("groupId") UUID groupId);
}
