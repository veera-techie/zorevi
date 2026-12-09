package com.zorevi.designer.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class DesignerStoreLocationDtos {
    private DesignerStoreLocationDtos() {}

    public record StoreLocationRequest(
            @NotBlank @Size(max = 80) String mallKey,
            @NotBlank @Size(max = 180) String mallName,
            @NotBlank @Size(max = 1000) String address,
            @NotBlank @Size(max = 160) String city,
            @Min(0) int fashionStores,
            @Size(max = 180) String storeName) {}

    public record ReplaceStoreLocationsRequest(@NotNull @Size(max = 40) List<@Valid StoreLocationRequest> locations) {}

    public record StoreLocationResponse(UUID id, String mallKey, String mallName, String address,
            String city, int fashionStores, String storeName, Instant createdAt, Instant updatedAt) {}
}
