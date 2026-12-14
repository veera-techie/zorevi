package com.zorevi.chat.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.chat.dto.BookingChatDtos.MessageRequest;
import com.zorevi.chat.dto.BookingChatDtos.MessageResponse;
import com.zorevi.chat.dto.BookingChatDtos.ReadReceiptEvent;
import com.zorevi.chat.entity.BookingChatMessageEntity;
import com.zorevi.chat.repository.BookingChatMessageRepository;
import com.zorevi.user.entity.UserEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class BookingChatService {
    private final BookingRepository bookings;
    private final BookingChatMessageRepository messages;
    private final BookingChatSseBroker broker;

    @Autowired
    public BookingChatService(BookingRepository bookings, BookingChatMessageRepository messages,
            BookingChatSseBroker broker) {
        this.bookings = bookings;
        this.messages = messages;
        this.broker = broker;
    }

    public BookingChatService(BookingRepository bookings, BookingChatMessageRepository messages) {
        this(bookings, messages, null);
    }

    @Transactional(transactionManager = "transactionManager")
    public List<MessageResponse> list(UserEntity user, String reference) {
        BookingEntity booking = participantBooking(user, reference);
        Instant now = Instant.now();
        List<BookingChatMessageEntity> rows = messages.findAllByBookingIdOrderByCreatedAtAscIdAsc(booking.getId());
        boolean updatedDelivery = false;
        for (BookingChatMessageEntity row : rows) {
            if (!row.getSenderId().equals(user.getId()) && row.getDeliveredAt() == null) {
                row.markDelivered(now);
                updatedDelivery = true;
            }
        }
        if (updatedDelivery) {
            messages.saveAll(rows);
        }
        return rows.stream().map(this::response).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public MessageResponse send(UserEntity user, String reference, MessageRequest request) {
        BookingEntity booking = participantBooking(user, reference);
        if (List.of("CANCELLED", "DECLINED", "COMPLETED").contains(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Messaging is closed for cancelled, declined, or completed bookings.");
        }
        if (!StringUtils.hasText(request.message())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a message before sending.");
        }
        BookingChatMessageEntity saved = messages.save(new BookingChatMessageEntity(
                booking.getId(), user.getId(), request.message().trim()));
        MessageResponse dto = response(saved);
        if (broker != null) {
            broker.publish(booking.getId(), "MESSAGE", dto);
        }
        return dto;
    }

    @Transactional(transactionManager = "transactionManager")
    public ReadReceiptEvent markRead(UserEntity user, String reference) {
        BookingEntity booking = participantBooking(user, reference);
        Instant now = Instant.now();
        List<BookingChatMessageEntity> unread = messages
                .findAllByBookingIdAndSenderIdNotAndReadAtIsNull(booking.getId(), user.getId());
        if (unread.isEmpty()) {
            return new ReadReceiptEvent(booking.getBookingReference(), user.getId(), now, List.of());
        }
        unread.forEach(msg -> msg.markRead(now));
        messages.saveAll(unread);
        ReadReceiptEvent event = new ReadReceiptEvent(
                booking.getBookingReference(),
                user.getId(),
                now,
                unread.stream().map(BookingChatMessageEntity::getId).toList());
        if (broker != null) {
            broker.publish(booking.getId(), "READ_RECEIPT", event);
        }
        return event;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public SseEmitter subscribe(UserEntity user, String reference) {
        BookingEntity booking = participantBooking(user, reference);
        if (broker == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Live chat stream unavailable.");
        }
        return broker.subscribe(booking.getId(), user.getId());
    }

    private BookingEntity participantBooking(UserEntity user, String reference) {
        BookingEntity booking = bookings.findByBookingReference(reference).orElseGet(() -> {
            try {
                return bookings.findById(UUID.fromString(reference)).orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
            } catch (IllegalArgumentException ignored) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found.");
            }
        });
        if (!booking.getCustomerId().equals(user.getId()) && !booking.getDesignerId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the customer and personal stylist on this booking can access its chat.");
        }
        return booking;
    }

    private MessageResponse response(BookingChatMessageEntity entity) {
        return new MessageResponse(
                entity.getId(),
                entity.getBookingId(),
                entity.getSenderId(),
                entity.getMessage(),
                entity.getDeliveredAt(),
                entity.getReadAt(),
                entity.getCreatedAt());
    }
}
