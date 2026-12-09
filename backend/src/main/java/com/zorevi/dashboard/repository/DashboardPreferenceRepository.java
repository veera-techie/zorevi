package com.zorevi.dashboard.repository;
import com.zorevi.dashboard.entity.DashboardPreferenceEntity;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface DashboardPreferenceRepository extends JpaRepository<DashboardPreferenceEntity,UUID> {}
