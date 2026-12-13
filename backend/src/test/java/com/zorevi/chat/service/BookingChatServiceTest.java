package com.zorevi.chat.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.chat.dto.BookingChatDtos.MessageRequest;
import com.zorevi.chat.dto.BookingChatDtos.ReadReceiptEvent;
import com.zorevi.chat.entity.BookingChatMessageEntity;
import com.zorevi.chat.repository.BookingChatMessageRepository;
import com.zorevi.user.entity.UserEntity;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class BookingChatServiceTest {
    @Test
    void supportsRealTimeSendReadTicksAndBlocksNonParticipants() {
        BookingRepository bookings = mock(BookingRepository.class);
        BookingChatMessageRepository messages = mock(BookingChatMessageRepository.class);
        BookingChatSseBroker broker = mock(BookingChatSseBroker.class);

        UUID customerId = UUID.randomUUID();
        UUID stylistId = UUID.randomUUID();
        UUID strangerId = UUID.randomUUID();

        UserEntity customer = mock(UserEntity.class);
        when(customer.getId()).thenReturn(customerId);
        UserEntity stylist = mock(UserEntity.class);
        when(stylist.getId()).thenReturn(stylistId);
        UserEntity stranger = mock(UserEntity.class);
        when(stranger.getId()).thenReturn(strangerId);

        BookingEntity booking = new BookingEntity("ZV-CHAT-1", customerId, stylistId, null, "Cust", "c@test.com",
                "Stylist", "ZFD-1", "Styling", "Casual", LocalDate.now().plusDays(1),
                LocalTime.of(11, 0), LocalTime.of(13, 0), 120,
                new BigDecimal("1000"), new BigDecimal("300"), new BigDecimal("700"),
                "Mall", null, "Inorbit", null, "Atrium", null, null);
        booking.transition("AWAITING_PAYMENT", null, null, true);
        booking.recordVerifiedPayment("ADVANCE", new BigDecimal("300.00"), true, false, 10);

        when(bookings.findByBookingReference("ZV-CHAT-1")).thenReturn(Optional.of(booking));
        when(messages.save(any(BookingChatMessageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingChatService svc = new BookingChatService(bookings, messages, broker);

        // Unauthorized stranger blocked
        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class,
                () -> svc.list(stranger, "ZV-CHAT-1"));
        assertEquals(403, forbidden.getStatusCode().value());

        // Customer sends message -> deliveredAt set + SSE push
        var sent = svc.send(customer, "ZV-CHAT-1", new MessageRequest("Meet near the main atrium"));
        assertNotNull(sent.deliveredAt());
        assertNull(sent.readAt());
        verify(broker).publish(any(), eq("MESSAGE"), any());

        // Stylist marks messages read -> readAt stamped + READ_RECEIPT pushed
        BookingChatMessageEntity msg = new BookingChatMessageEntity(booking.getId(), customerId, "Meet near the main atrium");
        when(messages.findAllByBookingIdAndSenderIdNotAndReadAtIsNull(booking.getId(), stylistId)).thenReturn(List.of(msg));
        ReadReceiptEvent receipt = svc.markRead(stylist, "ZV-CHAT-1");
        assertNotNull(msg.getReadAt());
        assertNotNull(receipt.readAt());
        verify(broker).publish(any(), eq("READ_RECEIPT"), eq(receipt));
    }
}
