package com.zorevi.designer.repository;

import com.zorevi.designer.entity.DesignerApplicationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DesignerApplicationRepository extends JpaRepository<DesignerApplicationEntity, String> {
}
