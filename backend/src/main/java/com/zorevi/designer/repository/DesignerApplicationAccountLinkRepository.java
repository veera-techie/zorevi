package com.zorevi.designer.repository;

import java.util.Optional;

import com.zorevi.designer.entity.DesignerApplicationAccountLinkEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DesignerApplicationAccountLinkRepository extends JpaRepository<DesignerApplicationAccountLinkEntity, String> {
    Optional<DesignerApplicationAccountLinkEntity> findByApplicationId(String applicationId);
    Optional<DesignerApplicationAccountLinkEntity> findTopByUserIdOrderByLinkedAtDesc(java.util.UUID userId);
}
