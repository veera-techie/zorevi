package com.zorevi.designer.controller;

import java.util.List;

import com.zorevi.designer.dto.DesignerStoreLocationDtos.ReplaceStoreLocationsRequest;
import com.zorevi.designer.dto.DesignerStoreLocationDtos.StoreLocationResponse;
import com.zorevi.designer.service.DesignerStoreLocationService;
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
@RequestMapping({"/api/personal-stylist/profile/locations", "/api/designer/profile/locations"})
public class DesignerStoreLocationController {
    private final DesignerStoreLocationService locations;

    public DesignerStoreLocationController(DesignerStoreLocationService locations) { this.locations = locations; }

    @GetMapping
    public List<StoreLocationResponse> get(Authentication authentication) {
        return locations.get(requireUser(authentication));
    }

    @PutMapping
    public List<StoreLocationResponse> replace(Authentication authentication,
            @Valid @RequestBody ReplaceStoreLocationsRequest request) {
        return locations.replace(requireUser(authentication), request);
    }

    private UserEntity requireUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to manage your personal stylist locations.");
        }
        return user;
    }
}
