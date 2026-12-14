package com.zorevi.admin.repository;

import com.zorevi.admin.entity.DesignerPayoutEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface DesignerPayoutRepository extends JpaRepository<DesignerPayoutEntity, UUID> {
    List<DesignerPayoutEntity> findAllByOrderByCreatedAtDesc();
    List<DesignerPayoutEntity> findAllByDesignerIdOrderByCreatedAtDesc(UUID designerId);
    Optional<DesignerPayoutEntity> findByBookingId(UUID bookingId);
    boolean existsByProviderReference(String providerReference);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select p from DesignerPayoutEntity p where p.id = :id")
    Optional<DesignerPayoutEntity> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") UUID id);
}
