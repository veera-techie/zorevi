package com.zorevi.designer.repository;
import java.util.List; import java.util.Optional; import java.util.UUID;
import com.zorevi.designer.entity.DesignerServiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
public interface DesignerServiceRepository extends JpaRepository<DesignerServiceEntity,UUID>{
    List<DesignerServiceEntity> findAllByDesignerIdOrderByCreatedAtDesc(UUID designerId);
    List<DesignerServiceEntity> findAllByDesignerIdAndActiveTrueOrderByCreatedAtDesc(UUID designerId);
    List<DesignerServiceEntity> findAllByOrderByCreatedAtDesc();
    Optional<DesignerServiceEntity> findByIdAndDesignerId(UUID id,UUID designerId);
    Optional<DesignerServiceEntity> findByDesignerIdAndNameIgnoreCaseAndActiveTrue(UUID designerId,String name);
}
