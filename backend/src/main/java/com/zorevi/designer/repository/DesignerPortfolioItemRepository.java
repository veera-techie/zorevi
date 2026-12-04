package com.zorevi.designer.repository;
import java.util.List; import java.util.Optional; import java.util.UUID;
import com.zorevi.designer.entity.DesignerPortfolioItemEntity;
import org.springframework.data.jpa.repository.JpaRepository;
public interface DesignerPortfolioItemRepository extends JpaRepository<DesignerPortfolioItemEntity,UUID>{List<DesignerPortfolioItemEntity> findAllByDesignerIdOrderByDisplayOrderAscCreatedAtDesc(UUID designerId);Optional<DesignerPortfolioItemEntity> findByIdAndDesignerId(UUID id,UUID designerId);}
