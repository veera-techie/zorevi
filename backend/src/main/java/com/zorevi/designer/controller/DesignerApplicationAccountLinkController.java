package com.zorevi.designer.controller;

import com.zorevi.designer.service.DesignerApplicationAccountLinkService;
import com.zorevi.user.entity.UserEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/designer-applications")
public class DesignerApplicationAccountLinkController {
    private final DesignerApplicationAccountLinkService service;

    public DesignerApplicationAccountLinkController(DesignerApplicationAccountLinkService service) { this.service = service; }

    @PostMapping("/{applicationId}/link")
    public DesignerApplicationAccountLinkService.LinkResponse link(@PathVariable String applicationId,
                                                                    Authentication authentication) {
        return service.link(applicationId, (UserEntity) authentication.getPrincipal());
    }
}
