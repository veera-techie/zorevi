package com.zorevi.chat.service;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Component
public class BookingChatSseBroker {
    private record Subscriber(UUID userId, SseEmitter emitter) {}

    private final Map<UUID, List<Subscriber>> rooms = new ConcurrentHashMap<>();

    public SseEmitter subscribe(UUID bookingId, UUID userId) {
        SseEmitter emitter = new SseEmitter(0L);
        Subscriber subscriber = new Subscriber(userId, emitter);
        rooms.computeIfAbsent(bookingId, k -> new CopyOnWriteArrayList<>()).add(subscriber);

        Runnable cleanup = () -> {
            List<Subscriber> list = rooms.get(bookingId);
            if (list != null) {
                list.remove(subscriber);
                if (list.isEmpty()) rooms.remove(bookingId);
            }
        };
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError((ex) -> cleanup.run());

        try {
            emitter.send(SseEmitter.event().name("CONNECTED").data(Map.of("bookingId", bookingId.toString())));
        } catch (IOException ignored) {
            cleanup.run();
        }
        return emitter;
    }

    public void publish(UUID bookingId, String eventName, Object payload) {
        List<Subscriber> list = rooms.get(bookingId);
        if (list == null || list.isEmpty()) return;
        for (Subscriber subscriber : list) {
            try {
                subscriber.emitter().send(SseEmitter.event().name(eventName).data(payload));
            } catch (Exception ex) {
                list.remove(subscriber);
            }
        }
    }
}
