package com.zorevi.profile.image.controller;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import com.zorevi.profile.image.entity.ProfileImageEntity;
import com.zorevi.profile.image.service.ProfileImageService;
import com.zorevi.user.entity.UserEntity;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profile/image")
public class ProfileImageController {
    private static final int MAX_BATCH_IDS = 200;
    private final ProfileImageService profileImages;

    public ProfileImageController(ProfileImageService profileImages) {
        this.profileImages = profileImages;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> create(Authentication authentication,
            @RequestParam(required = false) UUID userId, @RequestPart("file") MultipartFile file) {
        ProfileImageEntity image = profileImages.upload(requireUser(authentication), userId, file);
        return ResponseEntity.status(HttpStatus.CREATED).headers(imageHeaders(image)).build();
    }

    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> replace(Authentication authentication,
            @RequestParam(required = false) UUID userId, @RequestPart("file") MultipartFile file) {
        ProfileImageEntity image = profileImages.upload(requireUser(authentication), userId, file);
        return ResponseEntity.ok().headers(imageHeaders(image)).build();
    }

    @GetMapping("/versions")
    public ResponseEntity<Map<UUID, String>> versions(@RequestParam(required = false) List<UUID> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of());
        }
        List<UUID> bounded = userIds.size() > MAX_BATCH_IDS ? userIds.subList(0, MAX_BATCH_IDS) : userIds;
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(profileImages.publicUrls(bounded));
    }

    @GetMapping("/{userId}")
    public ResponseEntity<byte[]> get(@PathVariable UUID userId,
            @RequestParam(required = false) String v) {
        ProfileImageEntity image = profileImages.get(userId);
        String etag = etag(image);
        CacheControl cacheControl = (v != null && !v.isBlank())
                ? CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic()
                : CacheControl.noStore();
        return ResponseEntity.ok()
                .cacheControl(cacheControl)
                .eTag(etag)
                .lastModified(image.getUpdatedAt().toEpochMilli())
                .header("X-Profile-Image-Version", String.valueOf(image.getUpdatedAt().toEpochMilli()))
                .header("X-Profile-Image-Url", ProfileImageService.versionedUrl(image.getUserId(), image.getUpdatedAt()))
                .contentType(MediaType.parseMediaType(image.getContentType()))
                .contentLength(image.getFileSize())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + image.getFilename() + "\"")
                .body(image.getImageData());
    }

    @DeleteMapping
    public ResponseEntity<Void> delete(Authentication authentication, @RequestParam(required = false) UUID userId) {
        profileImages.delete(requireUser(authentication), userId);
        return ResponseEntity.noContent().build();
    }

    private UserEntity requireUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserEntity user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to change a profile image.");
        }
        return user;
    }

    private HttpHeaders imageHeaders(ProfileImageEntity image) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.ETAG, etag(image));
        headers.setLastModified(image.getUpdatedAt().toEpochMilli());
        headers.set("X-Profile-Image-Version", String.valueOf(image.getUpdatedAt().toEpochMilli()));
        headers.set("X-Profile-Image-Url", ProfileImageService.versionedUrl(image.getUserId(), image.getUpdatedAt()));
        headers.setCacheControl(CacheControl.noStore());
        return headers;
    }

    private String etag(ProfileImageEntity image) {
        return "\"" + image.getUpdatedAt().toEpochMilli() + "-" + image.getFileSize() + "\"";
    }
}
