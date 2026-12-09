package com.zorevi.catalog.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class PlatformServicePackageDtos {
    private PlatformServicePackageDtos() {}
    public record PackageRequest(@NotBlank @Size(max=180) String name,
            @NotBlank @Size(max=160) String categoryName, @Size(max=2000) String description,
            @NotNull @DecimalMin("0.00") BigDecimal price, @Min(1) @Max(720) int durationMinutes, boolean active) {}
    public record PackageResponse(UUID id, String name, String categoryName, String description,
            BigDecimal price, int durationMinutes, boolean active, Instant createdAt, Instant updatedAt) {}
}
