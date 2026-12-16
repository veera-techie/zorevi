package com.zorevi.booking.controller;

import com.zorevi.booking.dto.BookingDtos.SlotResponse;
import com.zorevi.booking.dto.DesignerAvailabilityDtos.*;
import com.zorevi.booking.service.DesignerAvailabilityService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class DesignerAvailabilityController {
    private final DesignerAvailabilityService service;
    public DesignerAvailabilityController(DesignerAvailabilityService service) { this.service = service; }

    @GetMapping({"/api/availability/personal-stylists/{designerId}/slots", "/api/availability/designers/{designerId}/slots"})
    public List<SlotResponse> slots(@PathVariable UUID designerId, @RequestParam LocalDate date,
            @RequestParam(defaultValue = "60") int durationMinutes) { return service.slots(designerId, date, durationMinutes); }

    @GetMapping({"/api/personal-stylist/availability", "/api/designer/availability"})
    public AvailabilityResponse mine(Authentication auth, @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        LocalDate start = from == null ? LocalDate.now() : from;
        LocalDate end = to == null ? start.plusDays(30) : to;
        return service.getMine(user(auth), start, end);
    }
    @PutMapping({"/api/personal-stylist/availability/weekly", "/api/designer/availability/weekly"})
    public AvailabilityResponse weekly(Authentication auth, @Valid @RequestBody ReplaceWeeklyScheduleRequest request) { return service.replaceWeekly(user(auth), request); }
    @PutMapping({"/api/personal-stylist/availability/vacation", "/api/designer/availability/vacation"})
    public AvailabilityResponse vacation(Authentication auth, @Valid @RequestBody VacationModeRequest request) { return service.setVacation(user(auth), request.enabled()); }
    @PutMapping({"/api/personal-stylist/availability/exceptions/{date}", "/api/designer/availability/exceptions/{date}"})
    public AvailabilityResponse exception(Authentication auth, @PathVariable LocalDate date, @Valid @RequestBody ExceptionRequest request) { return service.setException(user(auth), date, request); }
    @DeleteMapping({"/api/personal-stylist/availability/exceptions/{date}", "/api/designer/availability/exceptions/{date}"})
    public void deleteException(Authentication auth, @PathVariable LocalDate date) { service.deleteException(user(auth), date); }

    private UserEntity user(Authentication auth) { if (auth == null || !(auth.getPrincipal() instanceof UserEntity user)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to manage availability."); return user; }
}
