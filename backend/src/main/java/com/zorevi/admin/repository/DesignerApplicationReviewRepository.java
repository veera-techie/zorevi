package com.zorevi.admin.repository;

import java.util.UUID;

import com.zorevi.admin.entity.DesignerApplicationReviewEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DesignerApplicationReviewRepository extends JpaRepository<DesignerApplicationReviewEntity, UUID> {
}
