package com.zorevi.dashboard.repository;
import com.zorevi.dashboard.entity.UserNotificationEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface UserNotificationRepository extends JpaRepository<UserNotificationEntity,UUID> {
 List<UserNotificationEntity> findTop100ByUserIdOrderByCreatedAtDesc(UUID userId);
 Optional<UserNotificationEntity> findByIdAndUserId(UUID id,UUID userId);
 List<UserNotificationEntity> findAllByUserIdAndReadAtIsNull(UUID userId);
 long countByReadAtIsNull();
}
