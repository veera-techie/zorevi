package com.zorevi.designer.repository;
import java.util.Collection; import java.util.List; import java.util.Optional; import java.util.UUID;
import com.zorevi.designer.entity.DesignerServiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface DesignerServiceRepository extends JpaRepository<DesignerServiceEntity,UUID>{
 interface ActiveServiceDuration {
  UUID getDesignerId();
  Integer getDurationMinutes();
 }

 @Query("select s.designerId as designerId, min(s.durationMinutes) as durationMinutes from DesignerServiceEntity s where s.active = true and s.designerId in :designerIds group by s.designerId")
 List<ActiveServiceDuration> findActiveDurationsByDesignerIdIn(@Param("designerIds") Collection<UUID> designerIds);

 List<DesignerServiceEntity> findAllByDesignerIdOrderByCreatedAtDesc(UUID designerId);List<DesignerServiceEntity> findAllByDesignerIdAndActiveTrueOrderByCreatedAtDesc(UUID designerId);Optional<DesignerServiceEntity> findByIdAndDesignerId(UUID id,UUID designerId);Optional<DesignerServiceEntity> findByDesignerIdAndNameIgnoreCaseAndActiveTrue(UUID designerId,String name);}
