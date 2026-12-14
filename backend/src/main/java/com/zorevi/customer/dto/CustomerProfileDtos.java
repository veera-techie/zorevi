package com.zorevi.customer.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class CustomerProfileDtos {
    private CustomerProfileDtos() {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 160) String fullName,
            @Size(max = 40) String phoneNumber,
            @Size(max = 160) String city,
            @Size(max = 30) List<@NotBlank @Size(max = 80) String> preferredStyles) {}

    public record AddressRequest(
            @NotBlank @Size(max = 80) String label,
            @NotBlank @Size(max = 1000) String address) {}

    public record ProfileResponse(
            UUID userId,
            String customerCode,
            String fullName,
            String email,
            String phoneNumber,
            String city,
            List<String> preferredStyles,
            Instant createdAt,
            Instant updatedAt,
            String profileImageUrl) {
        public ProfileResponse(UUID userId, String customerCode, String fullName, String email,
                String phoneNumber, String city, List<String> preferredStyles, Instant createdAt, Instant updatedAt) {
            this(userId, customerCode, fullName, email, phoneNumber, city, preferredStyles, createdAt, updatedAt, null);
        }
    }

    public record AddressResponse(UUID id, String label, String address, Instant createdAt, Instant updatedAt) {}
}
