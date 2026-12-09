package com.zorevi.catalog.repository;
import java.util.List;
import com.zorevi.catalog.entity.FashionHubEntity;
import org.springframework.data.jpa.repository.JpaRepository;
public interface FashionHubRepository extends JpaRepository<FashionHubEntity,String> { List<FashionHubEntity> findAllByOrderByCityAscNameAsc(); List<FashionHubEntity> findAllByActiveTrueOrderByCityAscNameAsc(); }
