package com.zorevi.customer.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.zorevi.customer.dto.CustomerProfileDtos.AddressRequest;
import com.zorevi.customer.dto.CustomerProfileDtos.AddressResponse;
import com.zorevi.customer.dto.CustomerProfileDtos.ProfileResponse;
import com.zorevi.customer.dto.CustomerProfileDtos.UpdateProfileRequest;
import com.zorevi.customer.entity.CustomerAddressEntity;
import com.zorevi.customer.entity.CustomerProfileEntity;
import com.zorevi.customer.repository.CustomerAddressRepository;
import com.zorevi.customer.repository.CustomerProfileRepository;
import com.zorevi.profile.image.service.ProfileImageService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class CustomerProfileService {
    private static final TypeReference<List<String>> STYLES_TYPE = new TypeReference<>() {};

    private final CustomerProfileRepository profiles;
    private final CustomerAddressRepository addresses;
    private final UserRepository users;
    private final JsonMapper jsonMapper;
    private final ProfileImageService profileImages;

    @Autowired
    public CustomerProfileService(CustomerProfileRepository profiles, CustomerAddressRepository addresses,
            UserRepository users, JsonMapper jsonMapper, ProfileImageService profileImages) {
        this.profiles = profiles;
        this.addresses = addresses;
        this.users = users;
        this.jsonMapper = jsonMapper;
        this.profileImages = profileImages;
    }

    public CustomerProfileService(CustomerProfileRepository profiles, CustomerAddressRepository addresses,
            UserRepository users, JsonMapper jsonMapper) {
        this(profiles, addresses, users, jsonMapper, null);
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public ProfileResponse get(UserEntity user) {
        requireCustomer(user);
        CustomerProfileEntity profile = profiles.findById(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer profile not found."));
        return toResponse(user, profile);
    }

    @Transactional(transactionManager = "transactionManager")
    public ProfileResponse update(UserEntity user, UpdateProfileRequest request) {
        requireCustomer(user);
        CustomerProfileEntity profile = profiles.findById(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer profile not found."));
        Instant now = Instant.now();
        user.changeFullName(request.fullName().trim(), now);
        users.save(user);
        profile.update(clean(request.phoneNumber()), clean(request.city()), writeJson(request.preferredStyles() == null
                ? List.of() : request.preferredStyles().stream().map(String::trim).filter(value -> !value.isBlank()).distinct().toList()), now);
        profiles.save(profile);
        return toResponse(user, profile);
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public List<AddressResponse> listAddresses(UserEntity user) {
        requireCustomer(user);
        return addresses.findAllByUserIdOrderByCreatedAtAsc(user.getId()).stream().map(this::toAddressResponse).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public AddressResponse addAddress(UserEntity user, AddressRequest request) {
        requireCustomer(user);
        Instant now = Instant.now();
        return toAddressResponse(addresses.save(new CustomerAddressEntity(user.getId(), request.label().trim(), request.address().trim(), now)));
    }

    @Transactional(transactionManager = "transactionManager")
    public AddressResponse updateAddress(UserEntity user, UUID addressId, AddressRequest request) {
        requireCustomer(user);
        CustomerAddressEntity address = ownedAddress(user, addressId);
        address.update(request.label().trim(), request.address().trim(), Instant.now());
        return toAddressResponse(addresses.save(address));
    }

    @Transactional(transactionManager = "transactionManager")
    public void deleteAddress(UserEntity user, UUID addressId) {
        requireCustomer(user);
        addresses.delete(ownedAddress(user, addressId));
    }

    private CustomerAddressEntity ownedAddress(UserEntity user, UUID addressId) {
        return addresses.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Saved address not found."));
    }

    private void requireCustomer(UserEntity user) {
        if (user == null || !user.getRoles().contains(UserRole.CUSTOMER)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A customer account is required.");
        }
    }

    private ProfileResponse toResponse(UserEntity user, CustomerProfileEntity profile) {
        String imageUrl = profileImages != null ? profileImages.publicUrl(user.getId()) : null;
        return new ProfileResponse(user.getId(), user.getCustomerCode(), user.getFullName(), user.getEmail(),
                profile.getPhoneNumber(), profile.getCity(), readStyles(profile.getStylePreferencesJson()),
                profile.getCreatedAt(), profile.getUpdatedAt(), imageUrl);
    }

    private AddressResponse toAddressResponse(CustomerAddressEntity address) {
        return new AddressResponse(address.getId(), address.getLabel(), address.getAddress(), address.getCreatedAt(), address.getUpdatedAt());
    }

    private String writeJson(Object value) {
        try { return jsonMapper.writeValueAsString(value); }
        catch (JacksonException exception) { throw new IllegalStateException("Could not save customer style preferences.", exception); }
    }

    private List<String> readStyles(String value) {
        try { return jsonMapper.readValue(value, STYLES_TYPE); }
        catch (JacksonException exception) { throw new IllegalStateException("Could not read customer style preferences.", exception); }
    }

    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
