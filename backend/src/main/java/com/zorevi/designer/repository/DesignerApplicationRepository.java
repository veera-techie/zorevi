package com.zorevi.designer.repository;

import com.zorevi.designer.entity.DesignerApplicationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;

public interface DesignerApplicationRepository extends JpaRepository<DesignerApplicationEntity, String> {
    long countByStatusIgnoreCase(String status);
    boolean existsByEmailIgnoreCaseAndStatusIn(String email, Collection<String> statuses);
    boolean existsByEmailIgnoreCaseAndStatusIgnoreCaseAndApplicationIdNot(
            String email, String status, String applicationId);
}
