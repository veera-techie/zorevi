package com.zorevi.dashboard.repository;

import com.zorevi.dashboard.entity.WebsiteReviewEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteReviewRepository extends JpaRepository<WebsiteReviewEntity, UUID> {
    List<WebsiteReviewEntity> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId);
    List<WebsiteReviewEntity> findAllByModerationStatusOrderByCreatedAtDesc(String moderationStatus);
    List<WebsiteReviewEntity> findAllByOrderByCreatedAtDesc();
    Optional<WebsiteReviewEntity> findByBookingId(UUID bookingId);
    long countByModerationStatus(String moderationStatus);
}
