package com.zorevi.dashboard.repository;
import com.zorevi.dashboard.entity.BookingReviewEntity;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface BookingReviewRepository extends JpaRepository<BookingReviewEntity,UUID> {
 interface PublicReviewStats {
  UUID getDesignerId();
  Double getAverageRating();
  Long getReviewCount();
 }

 @Query("select r.designerId as designerId, avg(r.rating) as averageRating, count(r.id) as reviewCount from BookingReviewEntity r where r.moderationStatus = 'PUBLISHED' and r.designerId in :designerIds group by r.designerId")
 List<PublicReviewStats> findPublicStatsByDesignerIdIn(@Param("designerIds") Collection<UUID> designerIds);

 List<BookingReviewEntity> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId);
 List<BookingReviewEntity> findAllByDesignerIdAndModerationStatusOrderByCreatedAtDesc(UUID designerId,String status);
 List<BookingReviewEntity> findAllByOrderByCreatedAtDesc();
 Optional<BookingReviewEntity> findByBookingId(UUID bookingId);
 Optional<BookingReviewEntity> findByIdAndDesignerId(UUID id,UUID designerId);
 long countByModerationStatus(String status);
}
