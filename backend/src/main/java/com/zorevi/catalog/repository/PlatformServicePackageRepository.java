package com.zorevi.catalog.repository;

import java.util.List;
import java.util.UUID;
import com.zorevi.catalog.entity.PlatformServicePackageEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlatformServicePackageRepository extends JpaRepository<PlatformServicePackageEntity, UUID> {
    List<PlatformServicePackageEntity> findAllByOrderByCategoryNameAscNameAsc();
}
