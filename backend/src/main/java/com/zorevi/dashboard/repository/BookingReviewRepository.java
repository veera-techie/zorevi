package com.zorevi.dashboard.repository;
import com.zorevi.dashboard.entity.BookingReviewEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface BookingReviewRepository extends JpaRepository<BookingReviewEntity,UUID> {
 List<BookingReviewEntity> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId);
 List<BookingReviewEntity> findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(UUID designerId,String status);
 List<BookingReviewEntity> findAllByOrderByCreatedAtDesc();
 Optional<BookingReviewEntity> findByBookingId(UUID bookingId);
 Optional<BookingReviewEntity> findByIdAndDesignerId(UUID id,UUID designerId);
 long countByModerationStatus(String status);
}
