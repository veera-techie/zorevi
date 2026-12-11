package com.zorevi.designer.repository;

import java.util.List;
import java.util.UUID;

import com.zorevi.designer.entity.DesignerStoreLocationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DesignerStoreLocationRepository extends JpaRepository<DesignerStoreLocationEntity, UUID> {
    List<DesignerStoreLocationEntity> findAllByUserIdOrderByCreatedAtAsc(UUID userId);
    List<DesignerStoreLocationEntity> findAllByUserIdInOrderByCreatedAtAsc(List<UUID> userIds);
    void deleteAllByUserId(UUID userId);
}
