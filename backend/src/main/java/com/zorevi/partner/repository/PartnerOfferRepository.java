package com.zorevi.partner.repository;

import java.time.LocalDate;
import java.util.List;
import com.zorevi.partner.entity.PartnerOfferEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PartnerOfferRepository extends JpaRepository<PartnerOfferEntity, String> {
    List<PartnerOfferEntity> findAllByOrderByCreatedAtDesc();
    List<PartnerOfferEntity> findAllByActiveTrueAndValidUntilGreaterThanEqualOrderByCreatedAtDesc(LocalDate today);
}
