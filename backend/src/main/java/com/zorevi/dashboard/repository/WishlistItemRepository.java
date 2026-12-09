package com.zorevi.dashboard.repository;
import com.zorevi.dashboard.entity.WishlistItemEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface WishlistItemRepository extends JpaRepository<WishlistItemEntity,UUID> {
 List<WishlistItemEntity> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId);
 Optional<WishlistItemEntity> findByCustomerIdAndItemTypeAndItemId(UUID customerId,String itemType,String itemId);
}
