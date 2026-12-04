package com.zorevi.chat.service;

import java.util.List;
import java.util.UUID;
import com.zorevi.booking.entity.BookingEntity;
import com.zorevi.booking.repository.BookingRepository;
import com.zorevi.chat.dto.BookingChatDtos.MessageRequest;
import com.zorevi.chat.dto.BookingChatDtos.MessageResponse;
import com.zorevi.chat.entity.BookingChatMessageEntity;
import com.zorevi.chat.repository.BookingChatMessageRepository;
import com.zorevi.user.entity.UserEntity;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingChatService {
    private final BookingRepository bookings;
    private final BookingChatMessageRepository messages;

    public BookingChatService(BookingRepository bookings, BookingChatMessageRepository messages) {
        this.bookings = bookings;
        this.messages = messages;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public List<MessageResponse> list(UserEntity user, String reference) {
        BookingEntity booking = participantBooking(user, reference);
        return messages.findAllByBookingIdOrderByCreatedAtAscIdAsc(booking.getId()).stream()
                .map(this::response).toList();
    }

    @Transactional(transactionManager = "transactionManager")
    public MessageResponse send(UserEntity user, String reference, MessageRequest request) {
        BookingEntity booking = participantBooking(user, reference);
        if (!StringUtils.hasText(request.message())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a message before sending.");
        }
        return response(messages.save(new BookingChatMessageEntity(
                booking.getId(), user.getId(), request.message().trim())));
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the customer and designer on this booking can access its chat.");
        }
        return booking;
    }

    private MessageResponse response(BookingChatMessageEntity entity) {
        return new MessageResponse(entity.getId(), entity.getBookingId(), entity.getSenderId(),
                entity.getMessage(), entity.getCreatedAt());
    }
}
