package com.zorevi.designer.service;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.zorevi.designer.dto.DesignerStoreLocationDtos.ReplaceStoreLocationsRequest;
import com.zorevi.designer.dto.DesignerStoreLocationDtos.StoreLocationRequest;
import com.zorevi.designer.dto.DesignerStoreLocationDtos.StoreLocationResponse;
import com.zorevi.designer.entity.DesignerStoreLocationEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerStoreLocationRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DesignerStoreLocationService {
    private final DesignerStoreLocationRepository locations;
    private final DesignerProfileRepository profiles;

    public DesignerStoreLocationService(DesignerStoreLocationRepository locations, DesignerProfileRepository profiles) {
        this.locations = locations;
        this.profiles = profiles;
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public List<StoreLocationResponse> get(UserEntity user) {
        requireDesigner(user);
        return locations.findAllByUserIdOrderByCreatedAtAsc(user.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public List<StoreLocationResponse> replace(UserEntity user, ReplaceStoreLocationsRequest request) {
        requireDesigner(user);
        if (!profiles.existsById(user.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found.");
        }
        Set<String> keys = new HashSet<>();
        for (StoreLocationRequest location : request.locations()) {
            if (!keys.add(location.mallKey().trim())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each mall can appear only once.");
            }
        }
        locations.deleteAllByUserId(user.getId());
        // Flush deletes before reinserting rows with the same unique mall keys.
        locations.flush();
        Instant now = Instant.now();
        List<DesignerStoreLocationEntity> saved = locations.saveAll(request.locations().stream()
                .map(item -> new DesignerStoreLocationEntity(user.getId(), item.mallKey().trim(),
                        item.mallName().trim(), item.address().trim(), item.city().trim(), item.fashionStores(),
                        clean(item.storeName()), now))
                .toList());
        return saved.stream().map(this::toResponse).toList();
    }

    private void requireDesigner(UserEntity user) {
        if (user == null || !user.getRoles().contains(UserRole.PERSONAL_STYLIST)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An approved personal stylist account is required.");
        }
    }

    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }

    private StoreLocationResponse toResponse(DesignerStoreLocationEntity entity) {
        return new StoreLocationResponse(entity.getId(), entity.getMallKey(), entity.getMallName(), entity.getAddress(),
                entity.getCity(), entity.getFashionStores(), entity.getStoreName(), entity.getCreatedAt(), entity.getUpdatedAt());
    }
}
