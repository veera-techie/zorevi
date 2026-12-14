package com.zorevi.admin.repository;

import com.zorevi.admin.entity.BookingRefundEntity;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRefundRepository extends JpaRepository<BookingRefundEntity, UUID> {
    List<BookingRefundEntity> findAllByOrderByCreatedAtDesc();
    List<BookingRefundEntity> findAllByBookingId(UUID bookingId);
    List<BookingRefundEntity> findAllByBookingReferenceOrderByCreatedAtDesc(String bookingReference);
    Optional<BookingRefundEntity> findByBookingIdAndIdempotencyKey(UUID bookingId, String idempotencyKey);
    boolean existsByProviderReference(String providerReference);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from BookingRefundEntity r where r.id = :id")
    Optional<BookingRefundEntity> findByIdForUpdate(@Param("id") UUID id);
}
