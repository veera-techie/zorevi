package com.zorevi.payment.repository;

import com.zorevi.payment.entity.BookingPaymentAttemptEntity;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingPaymentAttemptRepository extends JpaRepository<BookingPaymentAttemptEntity, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select attempt from BookingPaymentAttemptEntity attempt where attempt.id = :id")
    Optional<BookingPaymentAttemptEntity> findByIdForUpdate(@Param("id") UUID id);

    Optional<BookingPaymentAttemptEntity> findByProviderEventId(String eventId);

    boolean existsByProviderEventId(String providerEventId);

    Optional<BookingPaymentAttemptEntity> findByBookingIdAndPaymentStageAndIdempotencyKey(
            UUID bookingId, String paymentStage, String idempotencyKey);

    List<BookingPaymentAttemptEntity> findAllByBookingReferenceOrderByCreatedAtDesc(String bookingReference);

    Optional<BookingPaymentAttemptEntity> findFirstByBookingIdAndPaymentStageAndStatusOrderByCreatedAtDesc(
            UUID bookingId, String stage, String status);

    Optional<BookingPaymentAttemptEntity> findFirstByBookingIdAndPaymentStageOrderByCreatedAtDesc(
            UUID bookingId, String stage);
}
