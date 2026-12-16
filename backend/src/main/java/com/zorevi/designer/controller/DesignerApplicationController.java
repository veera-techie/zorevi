package com.zorevi.designer.controller;

import com.zorevi.designer.dto.DesignerApplicationRequest;
import com.zorevi.designer.dto.DesignerApplicationResponse;
import com.zorevi.designer.service.DesignerApplicationService;
import com.zorevi.user.entity.UserEntity;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping({"/api/personal-stylist-applications", "/api/designer-applications"})
public class DesignerApplicationController {
	private final DesignerApplicationService service;

	public DesignerApplicationController(DesignerApplicationService service) {
		this.service = service;
	}

	@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<DesignerApplicationResponse> submit(
			@RequestPart("application") DesignerApplicationRequest request,
			@RequestPart(value = "governmentId", required = false) MultipartFile governmentId,
			@RequestPart(value = "certificates", required = false) List<MultipartFile> certificates,
			@RequestPart(value = "portfolioFiles", required = false) List<MultipartFile> portfolioFiles,
			Authentication authentication) {
		UserEntity user = authentication != null && authentication.getPrincipal() instanceof UserEntity account ? account : null;
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(service.submit(request, governmentId, certificates, portfolioFiles, user));
	}

	@PutMapping(value = "/{applicationId}", consumes = MediaType.APPLICATION_JSON_VALUE)
	public DesignerApplicationResponse update(@PathVariable String applicationId,
			@RequestBody DesignerApplicationRequest request,
			Authentication authentication) {
		UserEntity user = authentication != null && authentication.getPrincipal() instanceof UserEntity account ? account : null;
		return service.update(applicationId, request, user);
	}

	@GetMapping("/{applicationId}")
	public DesignerApplicationResponse get(@PathVariable String applicationId) {
		return service.get(applicationId);
	}
}
