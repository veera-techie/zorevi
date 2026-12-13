package com.zorevi.admin.repository;

import com.zorevi.admin.entity.AdminActionAuditEntity;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AdminActionAuditRepository extends JpaRepository<AdminActionAuditEntity, UUID> {
    @Query("select a from AdminActionAuditEntity a where (:action is null or a.action = :action) and (:entityType is null or a.entityType = :entityType)")
    Page<AdminActionAuditEntity> search(@Param("action") String action, @Param("entityType") String entityType, Pageable pageable);

    List<AdminActionAuditEntity> findTop10ByEntityReferenceOrderByCreatedAtDesc(String entityReference);
}
