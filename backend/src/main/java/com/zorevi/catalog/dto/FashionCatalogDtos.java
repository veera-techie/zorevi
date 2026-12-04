package com.zorevi.catalog.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.Valid;

public final class FashionCatalogDtos {
    private FashionCatalogDtos() {}
    public record CategoryRequest(@NotBlank @Size(max=160) String name, @NotBlank @Size(max=100) String slug, @Size(max=1000) String description, boolean active, int sortOrder) {}
    public record CategoryResponse(String id,String name,String slug,String description,boolean active,int sortOrder,Instant createdAt,Instant updatedAt) {}
    public record HubFloor(@NotBlank @Size(max=100) String name,@Size(max=100) List<@NotBlank @Size(max=120) String> stores) {}
    public record HubRequest(@NotBlank @Size(max=180) String name,@NotBlank @Size(max=160) String city,@NotBlank @Size(max=1000) String address,@Size(max=1000) String imagePath,@Size(max=2000) String description,@Size(max=160) String openingHours,@NotNull @DecimalMin("0") @DecimalMax("5") BigDecimal rating,@Min(0) int reviewCount,@Min(0) int fashionStoreCount,@Min(0) int totalStoreCount,@Size(max=40) List<@NotBlank @Size(max=100) String> amenities,@Size(max=40) List<@Valid ValidFloor> floors,@Size(max=40) List<@NotBlank @Size(max=160) String> meetingPoints,@jakarta.validation.constraints.DecimalMin("-90") @jakarta.validation.constraints.DecimalMax("90") Double latitude,@jakarta.validation.constraints.DecimalMin("-180") @jakarta.validation.constraints.DecimalMax("180") Double longitude,boolean active) {}
    public record ValidFloor(@NotBlank @Size(max=100) String name,@Size(max=100) List<@NotBlank @Size(max=120) String> stores) {}
    public record HubResponse(String id,String name,String city,String address,String image,String description,String openingHours,BigDecimal rating,int reviewCount,int fashionStores,int totalStores,List<String> amenities,List<HubFloor> floors,List<String> meetingPoints,Double latitude,Double longitude,boolean active,Instant createdAt,Instant updatedAt) {}
}
