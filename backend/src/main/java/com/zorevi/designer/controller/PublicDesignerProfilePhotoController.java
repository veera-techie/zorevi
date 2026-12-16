package com.zorevi.designer.controller;

import java.nio.file.Path;
import java.util.UUID;

import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.service.DesignerProfilePhotoStorage;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping({"/api/catalog/personal-stylists", "/api/catalog/designers"})
public class PublicDesignerProfilePhotoController {
    private final DesignerProfileRepository profiles;
    private final DesignerProfilePhotoStorage photos;

    public PublicDesignerProfilePhotoController(DesignerProfileRepository profiles, DesignerProfilePhotoStorage photos) {
        this.profiles = profiles;
        this.photos = photos;
    }

    @GetMapping("/{id}/profile-photo")
    public ResponseEntity<Resource> profilePhoto(@PathVariable UUID id) {
        DesignerProfileEntity profile = profiles.findById(id).filter(DesignerProfileEntity::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Personal stylist profile not found."));
        String storageKey = profile.getProfileImagePath();
        if (!photos.isManagedKey(storageKey, id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile photo not found.");
        }
        Path path = photos.resolve(storageKey, id);
        MediaType contentType = contentType(path);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + path.getFileName() + "\"")
                .contentType(contentType)
                .body(new FileSystemResource(path));
    }

    private MediaType contentType(Path path) {
        String name = path.getFileName().toString().toLowerCase(java.util.Locale.ROOT);
        if (name.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (name.endsWith(".webp")) return MediaType.parseMediaType("image/webp");
        return MediaType.IMAGE_JPEG;
    }
}
