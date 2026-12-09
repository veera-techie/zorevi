package com.zorevi.designer.controller;

import com.zorevi.designer.dto.DesignerProfileDtos.ProfileResponse;
import com.zorevi.designer.dto.DesignerProfileDtos.UpdateProfileRequest;
import com.zorevi.designer.service.DesignerProfileService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/designer/profile")
public class DesignerProfileController {
    private final DesignerProfileService profiles;

    public DesignerProfileController(DesignerProfileService profiles) { this.profiles = profiles; }

    @GetMapping
    public ProfileResponse get(Authentication authentication) { return profiles.get(requireUser(authentication)); }

    @PutMapping
    public ProfileResponse update(Authentication authentication, @Valid @RequestBody UpdateProfileRequest request) {
        return profiles.update(requireUser(authentication), request);
    }

    private UserEntity requireUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access your designer profile.");
        }
        return user;
    }
}
