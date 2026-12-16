package com.zorevi.auth.dto;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AccountDtos {
    private AccountDtos() {}

    public record RegisterRequest(@NotBlank @Size(min = 2, max = 160) String fullName,
                                  @NotBlank @Email @Size(max = 320) String email,
                                  @Size(max = 40) String username,
                                  @NotBlank @Size(min = 8, max = 72)
                                  @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).+$",
                                          message = "Password must be 8-72 characters and include uppercase, lowercase, a number, and a special character.") String password,
                                  boolean termsAccepted) {}
    public record LoginRequest(@Size(max = 320) String username, @Email String email,
                               @NotBlank String password, @NotBlank String role) {
        public String identifier() {
            return username != null && !username.isBlank() ? username : email;
        }
    }
    public record VerifyRequest(@NotBlank @Email String email, @NotBlank @Size(min = 6, max = 6) String code) {}
    public record EmailRequest(@NotBlank @Email String email) {}
    public record ResetPasswordRequest(@NotBlank @Email String email,
                                      @NotBlank @Size(min = 6, max = 6) String code,
                                      @NotBlank @Size(min = 8, max = 72)
                                      @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).+$",
                                              message = "Password must be 8-72 characters and include uppercase, lowercase, a number, and a special character.") String newPassword) {}
    public record UserResponse(UUID id, String username, String customerId, String designerId, String name, String email, String role,
                               Set<String> roles, boolean emailVerified, Instant createdAt, String profileImageUrl) {
        public UserResponse(UUID id, String username, String customerId, String designerId, String name, String email, String role,
                            Set<String> roles, boolean emailVerified, Instant createdAt) {
            this(id, username, customerId, designerId, name, email, role, roles, emailVerified, createdAt, null);
        }

        @JsonProperty("personalStylistId")
        public String personalStylistId() {
            return designerId;
        }

        @JsonProperty("personalStylistCode")
        public String personalStylistCode() {
            return designerId;
        }

        @JsonProperty("personalStylistRole")
        public String personalStylistRole() {
            return "designer".equalsIgnoreCase(role) ? "personal_stylist" : role;
        }
    }
    public record RegistrationResponse(String message, String email, String username, String customerId) {}
    public record MessageResponse(String message) {}
}
