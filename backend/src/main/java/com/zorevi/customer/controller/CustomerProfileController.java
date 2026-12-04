package com.zorevi.customer.controller;

import java.util.List;
import java.util.UUID;

import com.zorevi.customer.dto.CustomerProfileDtos.AddressRequest;
import com.zorevi.customer.dto.CustomerProfileDtos.AddressResponse;
import com.zorevi.customer.dto.CustomerProfileDtos.ProfileResponse;
import com.zorevi.customer.dto.CustomerProfileDtos.UpdateProfileRequest;
import com.zorevi.customer.service.CustomerProfileService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/customer/profile")
public class CustomerProfileController {
    private final CustomerProfileService profiles;

    public CustomerProfileController(CustomerProfileService profiles) { this.profiles = profiles; }

    @GetMapping
    public ProfileResponse get(Authentication authentication) { return profiles.get(requireUser(authentication)); }

    @PutMapping
    public ProfileResponse update(Authentication authentication, @Valid @RequestBody UpdateProfileRequest request) {
        return profiles.update(requireUser(authentication), request);
    }

    @GetMapping("/addresses")
    public List<AddressResponse> listAddresses(Authentication authentication) {
        return profiles.listAddresses(requireUser(authentication));
    }

    @PostMapping("/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    public AddressResponse addAddress(Authentication authentication, @Valid @RequestBody AddressRequest request) {
        return profiles.addAddress(requireUser(authentication), request);
    }

    @PutMapping("/addresses/{addressId}")
    public AddressResponse updateAddress(Authentication authentication, @PathVariable UUID addressId,
            @Valid @RequestBody AddressRequest request) {
        return profiles.updateAddress(requireUser(authentication), addressId, request);
    }

    @DeleteMapping("/addresses/{addressId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddress(Authentication authentication, @PathVariable UUID addressId) {
        profiles.deleteAddress(requireUser(authentication), addressId);
    }

    private UserEntity requireUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access your customer profile.");
        }
        return user;
    }
}
