package com.zorevi.designer.repository;

import java.util.Optional;
import java.util.UUID;
import jakarta.persistence.LockModeType;

import com.zorevi.designer.entity.DesignerProfileEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface DesignerProfileRepository extends JpaRepository<DesignerProfileEntity, UUID> {
    Optional<DesignerProfileEntity> findByApplicationId(String applicationId);
    List<DesignerProfileEntity> findAllByActiveTrueOrderByDisplayNameAsc();
    List<DesignerProfileEntity> findAllByActiveTrueAndCityIgnoreCaseOrderByDisplayNameAsc(String city);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select profile from DesignerProfileEntity profile where profile.userId = :userId")
    Optional<DesignerProfileEntity> findByUserIdForUpdate(@Param("userId") UUID userId);
}
