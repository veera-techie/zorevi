package com.zorevi.dashboard.repository;
import com.zorevi.dashboard.entity.SupportTicketEntity;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface SupportTicketRepository extends JpaRepository<SupportTicketEntity,UUID>{
 List<SupportTicketEntity> findAllByUserIdOrderByCreatedAtDesc(UUID userId);
 List<SupportTicketEntity> findAllByOrderByCreatedAtDesc();
}
