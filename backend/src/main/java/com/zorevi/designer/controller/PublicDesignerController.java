package com.zorevi.designer.controller;

import java.util.List;
import java.util.UUID;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerResponse;
import com.zorevi.designer.dto.PublicDesignerDtos.PublicDesignerDetailResponse;
import com.zorevi.designer.service.PublicDesignerService;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/catalog/personal-stylists", "/api/catalog/designers"})
public class PublicDesignerController {
    private final PublicDesignerService designers;
    public PublicDesignerController(PublicDesignerService designers) { this.designers = designers; }

    @GetMapping
    public List<PublicDesignerResponse> list(@RequestParam(required = false) String city) {
        return designers.list(city);
    }

    @GetMapping("/{id}")
    public PublicDesignerDetailResponse get(@PathVariable String id) {
        try { return designers.get(UUID.fromString(id)); }
        catch (IllegalArgumentException exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid personal stylist id."); }
    }
}
