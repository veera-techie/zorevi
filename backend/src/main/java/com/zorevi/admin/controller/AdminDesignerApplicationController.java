package com.zorevi.admin.controller;

import java.util.List;
import java.nio.file.Path;

import com.zorevi.admin.dto.DesignerApplicationReviewDtos.ApplicationItem;
import com.zorevi.admin.dto.DesignerApplicationReviewDtos.ReviewRequest;
import com.zorevi.admin.dto.DesignerApplicationReviewDtos.ReviewResponse;
import com.zorevi.admin.service.DesignerApplicationReviewService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.security.core.Authentication;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/admin/personal-stylist-applications", "/api/admin/designer-applications"})
public class AdminDesignerApplicationController {
    private final DesignerApplicationReviewService service;

    public AdminDesignerApplicationController(DesignerApplicationReviewService service) { this.service = service; }

    @GetMapping
    public List<ApplicationItem> list() { return service.list(); }


    @PostMapping("/{applicationId}/review")
    public ReviewResponse review(@PathVariable String applicationId, @Valid @RequestBody ReviewRequest request,
                                 Authentication authentication) {
        UserEntity admin = (UserEntity) authentication.getPrincipal();
        return service.review(applicationId, admin.getId(), request.decision(), request.note());
    }

    @GetMapping("/{applicationId}/documents/{storageName}")
    public ResponseEntity<Resource> document(@PathVariable String applicationId, @PathVariable String storageName) {
        Path path = service.document(applicationId, storageName);
        Resource resource = new FileSystemResource(path);
        return ResponseEntity.ok()
                .contentType(MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(path.getFileName().toString()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(resource);
    }
}
