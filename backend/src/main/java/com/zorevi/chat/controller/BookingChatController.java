package com.zorevi.chat.controller;

import java.util.List;
import com.zorevi.chat.dto.BookingChatDtos.MessageRequest;
import com.zorevi.chat.dto.BookingChatDtos.MessageResponse;
import com.zorevi.chat.service.BookingChatService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/bookings/{reference}/chat/messages")
public class BookingChatController {
    private final BookingChatService chat;
    public BookingChatController(BookingChatService chat) { this.chat = chat; }

    @GetMapping
    public List<MessageResponse> list(Authentication auth, @PathVariable String reference) {
        return chat.list(user(auth), reference);
    }

    @PostMapping
    public MessageResponse send(Authentication auth, @PathVariable String reference,
            @Valid @RequestBody MessageRequest request) {
        return chat.send(user(auth), reference, request);
    }

    private UserEntity user(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access booking chat.");
        }
        return user;
    }
}
