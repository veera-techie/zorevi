package com.zorevi.chat.repository;

import java.util.List;
import java.util.UUID;
import com.zorevi.chat.entity.BookingChatMessageEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingChatMessageRepository extends JpaRepository<BookingChatMessageEntity, UUID> {
    List<BookingChatMessageEntity> findAllByBookingIdOrderByCreatedAtAscIdAsc(UUID bookingId);
    List<BookingChatMessageEntity> findAllByBookingIdAndSenderIdNotAndReadAtIsNull(UUID bookingId, UUID senderId);
    long countByBookingIdAndSenderIdNotAndReadAtIsNull(UUID bookingId, UUID senderId);
}
