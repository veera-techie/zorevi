package com.zorevi.designer.controller;

import com.zorevi.designer.dto.DesignerProfileDtos.ProfileResponse;
import com.zorevi.designer.dto.DesignerProfileDtos.UpdateProfileRequest;
import com.zorevi.designer.service.DesignerProfileService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

@RestController
@RequestMapping({"/api/personal-stylist/profile", "/api/designer/profile"})
public class DesignerProfileController {
    private final DesignerProfileService profiles;

    public DesignerProfileController(DesignerProfileService profiles) { this.profiles = profiles; }

    @GetMapping
    public ProfileResponse get(Authentication authentication) { return profiles.get(requireUser(authentication)); }

    @PutMapping
    public ProfileResponse update(Authentication authentication, @Valid @RequestBody UpdateProfileRequest request) {
        return profiles.update(requireUser(authentication), request);
    }

    @PostMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProfileResponse uploadPhoto(Authentication authentication, @RequestPart("file") MultipartFile file) throws IOException {
        return profiles.uploadProfilePhoto(requireUser(authentication), file);
    }

    @DeleteMapping("/photo")
    public ProfileResponse deletePhoto(Authentication authentication) {
        return profiles.deleteProfilePhoto(requireUser(authentication));
    }

    private UserEntity requireUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access your personal stylist profile.");
        }
        return user;
    }
}
