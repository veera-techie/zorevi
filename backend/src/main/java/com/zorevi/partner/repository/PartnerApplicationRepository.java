package com.zorevi.partner.repository;

import java.util.List;
import com.zorevi.partner.entity.PartnerApplicationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PartnerApplicationRepository extends JpaRepository<PartnerApplicationEntity, String> {
    List<PartnerApplicationEntity> findAllByOrderBySubmittedAtDesc();
    boolean existsByBusinessEmailIgnoreCaseAndStatusIn(String businessEmail, List<String> statuses);
}
