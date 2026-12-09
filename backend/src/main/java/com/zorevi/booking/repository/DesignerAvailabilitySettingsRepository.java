package com.zorevi.booking.repository;
import java.util.UUID; import com.zorevi.booking.entity.DesignerAvailabilitySettingsEntity; import org.springframework.data.jpa.repository.JpaRepository;
public interface DesignerAvailabilitySettingsRepository extends JpaRepository<DesignerAvailabilitySettingsEntity,UUID>{}
