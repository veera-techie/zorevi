package com.zorevi.profile.image.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.zorevi.profile.image.entity.ProfileImageEntity;
import com.zorevi.profile.image.service.ProfileImageService;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ProfileImageControllerTest {
    @Mock
    private ProfileImageService profileImages;

    private ProfileImageController controller;

    @BeforeEach
    void setUp() {
        controller = new ProfileImageController(profileImages);
    }

    @Test
    void createAndReplaceReturnVersionHeaders() {
        UUID userId = UUID.randomUUID();
        UserEntity user = new UserEntity("Ananya", "ananya@example.com", "hash", Instant.now(), UserRole.CUSTOMER);
        ReflectionTestUtils.setField(user, "id", userId);
        Authentication auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
        MockMultipartFile file = new MockMultipartFile("file", "photo.png", "image/png", new byte[] { 1, 2, 3 });
        Instant updated = Instant.ofEpochMilli(1797165123000L);
        ProfileImageEntity entity = new ProfileImageEntity(userId, new byte[] { 1, 2, 3 }, "image/png", "photo.png", updated);

        when(profileImages.upload(user, null, file)).thenReturn(entity);

        ResponseEntity<Void> created = controller.create(auth, null, file);
        assertEquals(HttpStatus.CREATED, created.getStatusCode());
        assertEquals("1797165123000", created.getHeaders().getFirst("X-Profile-Image-Version"));
        assertEquals("/api/profile/image/" + userId + "?v=1797165123000",
                created.getHeaders().getFirst("X-Profile-Image-Url"));

        ResponseEntity<Void> replaced = controller.replace(auth, null, file);
        assertEquals(HttpStatus.OK, replaced.getStatusCode());
        assertEquals("/api/profile/image/" + userId + "?v=1797165123000",
                replaced.getHeaders().getFirst("X-Profile-Image-Url"));
    }

    @Test
    void getSetsImmutableCacheControlOnlyWhenVersionPresent() {
        UUID userId = UUID.randomUUID();
        Instant updated = Instant.ofEpochMilli(1797165123000L);
        ProfileImageEntity entity = new ProfileImageEntity(userId, new byte[] { 9, 8, 7 }, "image/jpeg", "pic.jpg", updated);
        when(profileImages.get(userId)).thenReturn(entity);

        ResponseEntity<byte[]> versioned = controller.get(userId, "1797165123000");
        assertEquals(HttpStatus.OK, versioned.getStatusCode());
        assertNotNull(versioned.getHeaders().getCacheControl());
        assertTrue(versioned.getHeaders().getCacheControl().contains("max-age=31536000"));
        assertEquals("image/jpeg", versioned.getHeaders().getContentType().toString());

        ResponseEntity<byte[]> unversioned = controller.get(userId, null);
        assertTrue(unversioned.getHeaders().getCacheControl().contains("no-store"));
    }

    @Test
    void versionsReturnsBatchedMapAndDeleteReturnsNoContent() {
        UUID userId = UUID.randomUUID();
        UserEntity user = new UserEntity("Aarohi", "aarohi@example.com", "hash", Instant.now(), UserRole.DESIGNER);
        ReflectionTestUtils.setField(user, "id", userId);
        Authentication auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());

        when(profileImages.publicUrls(List.of(userId)))
                .thenReturn(Map.of(userId, "/api/profile/image/" + userId + "?v=100"));

        ResponseEntity<Map<UUID, String>> versions = controller.versions(List.of(userId));
        assertEquals(HttpStatus.OK, versions.getStatusCode());
        assertEquals("/api/profile/image/" + userId + "?v=100", versions.getBody().get(userId));

        ResponseEntity<Void> deleted = controller.delete(auth, null);
        assertEquals(HttpStatus.NO_CONTENT, deleted.getStatusCode());
        verify(profileImages).delete(user, null);
    }
}
