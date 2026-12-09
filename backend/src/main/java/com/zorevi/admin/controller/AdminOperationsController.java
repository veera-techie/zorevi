package com.zorevi.admin.controller;

import com.zorevi.admin.dto.AdminOperationDtos.*;
import com.zorevi.admin.service.AdminActionAuditService;
import com.zorevi.admin.service.AdminOperationsService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminOperationsController {
    private final AdminOperationsService operations;
    private final AdminActionAuditService audit;
    public AdminOperationsController(AdminOperationsService operations, AdminActionAuditService audit) { this.operations=operations; this.audit=audit; }

    @GetMapping("/audit-logs") public AuditPage auditLogs(Authentication auth,
            @RequestParam(required=false) String action, @RequestParam(required=false) String entityType,
            @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="25") int size) {
        return audit.list(action,entityType,page,size);
    }
    @GetMapping("/reports/{report}") public ResponseEntity<String> report(Authentication auth,@PathVariable String report) {
        String csv=operations.export(user(auth),report);
        String safeReport=report.replaceAll("[^A-Za-z0-9_-]", "").toLowerCase(java.util.Locale.ROOT);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"zorevi-"+safeReport+".csv\"").body(csv);
    }
    @PatchMapping("/accounts/{id}/status") public ResponseEntity<Void> accountStatus(Authentication auth,@PathVariable UUID id,@Valid @RequestBody AccountStatusRequest body) {
        operations.setAccountEnabled(user(auth),id,body); return ResponseEntity.noContent().build();
    }
    @GetMapping("/refunds") public RecordPage<RefundItem> refunds(Authentication auth,@RequestParam(required=false) String status,@RequestParam(required=false) String search,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="25") int size){return operations.listRefunds(user(auth),status,search,page,size);}
    @PostMapping("/refunds") public RefundItem createRefund(Authentication auth,@Valid @RequestBody RefundCreateRequest body){return operations.createRefund(user(auth),body);}
    @PatchMapping("/refunds/{id}") public RefundItem updateRefund(Authentication auth,@PathVariable UUID id,@Valid @RequestBody MoneyActionRequest body){return operations.updateRefund(user(auth),id,body);}
    @GetMapping("/payouts") public RecordPage<PayoutItem> payouts(Authentication auth,@RequestParam(required=false) String status,@RequestParam(required=false) String search,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="25") int size){return operations.listPayouts(user(auth),status,search,page,size);}
    @PostMapping("/payouts") public PayoutItem createPayout(Authentication auth,@Valid @RequestBody PayoutCreateRequest body){return operations.createPayout(user(auth),body);}
    @PatchMapping("/payouts/{id}") public PayoutItem updatePayout(Authentication auth,@PathVariable UUID id,@Valid @RequestBody MoneyActionRequest body){return operations.updatePayout(user(auth),id,body);}

    private UserEntity user(Authentication a){if(a==null||!(a.getPrincipal() instanceof UserEntity u))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in to access admin tools.");return u;}
}
