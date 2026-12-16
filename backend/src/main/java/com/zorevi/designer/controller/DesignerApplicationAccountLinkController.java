package com.zorevi.designer.controller;

import com.zorevi.designer.service.DesignerApplicationAccountLinkService;
import com.zorevi.user.entity.UserEntity;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/auth/personal-stylist-applications", "/api/auth/designer-applications"})
public class DesignerApplicationAccountLinkController {
    private final DesignerApplicationAccountLinkService service;

    public DesignerApplicationAccountLinkController(DesignerApplicationAccountLinkService service) { this.service = service; }

    @GetMapping("/mine")
    public DesignerApplicationAccountLinkService.ApplicationStatusResponse mine(Authentication authentication) {
        return service.myApplication((UserEntity) authentication.getPrincipal());
    }

    @PostMapping("/{applicationId}/link")
    public DesignerApplicationAccountLinkService.LinkResponse link(@PathVariable String applicationId,
                                                                    Authentication authentication) {
        return service.link(applicationId, (UserEntity) authentication.getPrincipal());
    }

    @PostMapping("/{applicationId}/register")
    public DesignerApplicationAccountLinkService.ApplicantRegistrationResponse register(
            @PathVariable String applicationId, @Valid @RequestBody ApplicantRegistrationRequest request) {
        return service.register(applicationId, request.password(), request.termsAccepted());
    }

    public record ApplicantRegistrationRequest(
            @NotBlank @Size(min = 8, max = 72)
            @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).+$",
                    message = "Password must be 8-72 characters and include uppercase, lowercase, a number, and a special character.")
            String password,
            boolean termsAccepted) {}
}
