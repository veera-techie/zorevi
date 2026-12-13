package com.zorevi.admin.service;

import com.zorevi.admin.dto.AdminOperationDtos.AuditItem;
import com.zorevi.admin.dto.AdminOperationDtos.AuditPage;
import com.zorevi.admin.entity.AdminActionAuditEntity;
import com.zorevi.admin.repository.AdminActionAuditRepository;
import com.zorevi.user.entity.UserEntity;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

@Service
public class AdminActionAuditService {
    private final AdminActionAuditRepository audit;
    private final ObjectMapper json;
    public AdminActionAuditService(AdminActionAuditRepository audit, ObjectMapper json) { this.audit = audit; this.json = json; }
    public void record(UserEntity actor, String action, String entityType, String reference, Map<String, ?> details) {
        try {
            audit.save(new AdminActionAuditEntity(actor.getId(), actor.getEmail(), action, entityType, reference,
                    json.writeValueAsString(details == null ? Map.of() : details)));
        } catch (Exception e) { throw new IllegalStateException("Could not record admin audit event.", e); }
    }
    public AuditPage list(String action, String entityType, int page, int size) {
        var result = audit.search(action, entityType, PageRequest.of(Math.max(0,page), Math.max(1,Math.min(size,100)), Sort.by(Sort.Direction.DESC,"createdAt")));
        return new AuditPage(result.getContent().stream().map(this::toItem).toList(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }
    public List<AuditItem> listByEntityReference(String reference) {
        return audit.findTop10ByEntityReferenceOrderByCreatedAtDesc(reference).stream().map(this::toItem).toList();
    }
    private AuditItem toItem(AdminActionAuditEntity a) {
        return new AuditItem(a.getId(), a.getActorId(), a.getActorEmail(), a.getAction(), a.getEntityType(), a.getEntityReference(), a.getDetailsJson(), a.getCreatedAt());
    }
}
