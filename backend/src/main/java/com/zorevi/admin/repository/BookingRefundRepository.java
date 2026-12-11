package com.zorevi.admin.repository;

import com.zorevi.admin.entity.BookingRefundEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface BookingRefundRepository extends JpaRepository<BookingRefundEntity, UUID> {
    List<BookingRefundEntity> findAllByOrderByCreatedAtDesc();
    List<BookingRefundEntity> findAllByBookingId(UUID bookingId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select r from BookingRefundEntity r where r.id = :id")
    Optional<BookingRefundEntity> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") UUID id);
}
