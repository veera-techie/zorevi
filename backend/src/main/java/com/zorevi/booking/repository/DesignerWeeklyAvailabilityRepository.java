package com.zorevi.booking.repository;
import java.util.List; import java.util.UUID; import com.zorevi.booking.entity.DesignerWeeklyAvailabilityEntity; import com.zorevi.booking.entity.DesignerWeeklyAvailabilityId; import org.springframework.data.jpa.repository.JpaRepository;
public interface DesignerWeeklyAvailabilityRepository extends JpaRepository<DesignerWeeklyAvailabilityEntity,DesignerWeeklyAvailabilityId>{List<DesignerWeeklyAvailabilityEntity> findAllByDesignerIdOrderByDayOfWeekAsc(UUID designerId);void deleteAllByDesignerId(UUID designerId);}
