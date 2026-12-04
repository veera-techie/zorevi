package com.zorevi.chat.dto;

import java.time.Instant;
import java.util.UUID;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class BookingChatDtos {
    private BookingChatDtos() {}

    public record MessageRequest(@NotBlank @Size(max = 4000) String message) {}
    public record MessageResponse(UUID id, UUID bookingId, UUID senderId, String message, Instant createdAt) {}
}
