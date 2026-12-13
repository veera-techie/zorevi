package com.zorevi.chat.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class BookingChatDtos {
    private BookingChatDtos() {}

    public record MessageRequest(@NotBlank @Size(max = 4000) String message) {}

    public record MessageResponse(
            UUID id,
            UUID bookingId,
            UUID senderId,
            String message,
            Instant deliveredAt,
            Instant readAt,
            Instant createdAt) {}

    public record ReadReceiptEvent(
            String bookingReference,
            UUID readerId,
            Instant readAt,
            List<UUID> messageIds) {}
}
