package com.zorevi.catalog.repository;
import java.util.List;
import com.zorevi.catalog.entity.FashionCategoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;
public interface FashionCategoryRepository extends JpaRepository<FashionCategoryEntity,String> { List<FashionCategoryEntity> findAllByOrderBySortOrderAscNameAsc(); List<FashionCategoryEntity> findAllByActiveTrueOrderBySortOrderAscNameAsc(); }
