package com.zorevi.profile.image.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import javax.imageio.ImageIO;

import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.service.DesignerProfilePhotoStorage;
import com.zorevi.profile.image.entity.ProfileImageEntity;
import com.zorevi.profile.image.repository.ProfileImageRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class ProfileImageServiceTest {
    @Mock
    private ProfileImageRepository images;
    @Mock
    private UserRepository users;
    @Mock
    private DesignerProfileRepository designerProfiles;
    @Mock
    private DesignerProfilePhotoStorage legacyPhotos;

    private ProfileImageService service;

    @BeforeEach
    void setUp() {
        service = new ProfileImageService(images, users, designerProfiles, legacyPhotos);
    }

    @Test
    void customerUploadStoresValidPngAndReplaceUpdatesExistingRecord() throws IOException {
        UUID customerId = UUID.randomUUID();
        UserEntity customer = userWithId(customerId, "Ananya", "ananya@example.com", UserRole.CUSTOMER);
        byte[] firstPng = validImageBytes("png");
        byte[] secondPng = validImageBytes("png");

        when(users.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(images.findById(customerId)).thenReturn(Optional.empty());
        when(images.save(any(ProfileImageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        ProfileImageEntity created = service.upload(customer, null,
                new MockMultipartFile("file", "../avatar.png", "image/png", firstPng));

        assertEquals(customerId, created.getUserId());
        assertEquals("image/png", created.getContentType());
        assertEquals("avatar.png", created.getFilename());
        assertEquals(firstPng.length, created.getFileSize());
        assertArrayEquals(firstPng, created.getImageData());

        when(images.findById(customerId)).thenReturn(Optional.of(created));
        ProfileImageEntity replaced = service.upload(customer, null,
                new MockMultipartFile("file", "updated.png", "image/png", secondPng));

        assertEquals(customerId, replaced.getUserId());
        assertEquals("updated.png", replaced.getFilename());
        assertArrayEquals(secondPng, replaced.getImageData());
    }

    @Test
    void stylistUploadStoresValidJpegAndClearsLegacyDiskPhoto() throws IOException {
        UUID stylistId = UUID.randomUUID();
        UserEntity stylist = userWithId(stylistId, "Aarohi", "aarohi@example.com", UserRole.DESIGNER);
        byte[] jpegBytes = validImageBytes("jpg");

        DesignerProfileEntity profile = mock(DesignerProfileEntity.class);
        when(profile.getProfileImagePath()).thenReturn("/uploads/legacy.jpg");
        when(users.findByIdForUpdate(stylistId)).thenReturn(Optional.of(stylist));
        when(designerProfiles.findById(stylistId)).thenReturn(Optional.of(profile));
        when(legacyPhotos.isManagedKey("/uploads/legacy.jpg", stylistId)).thenReturn(true);
        when(images.findById(stylistId)).thenReturn(Optional.empty());
        when(images.save(any(ProfileImageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        ProfileImageEntity saved = service.upload(stylist, null,
                new MockMultipartFile("file", "stylist.jpg", "image/jpeg", jpegBytes));

        assertEquals("image/jpeg", saved.getContentType());
        assertArrayEquals(jpegBytes, saved.getImageData());
        verify(profile).updateProfileImagePath(any(), any());
        verify(designerProfiles).save(profile);
        verify(legacyPhotos).delete("/uploads/legacy.jpg", stylistId);
    }

    @Test
    void uploadAcceptsValidLosslessWebp() {
        UUID customerId = UUID.randomUUID();
        UserEntity customer = userWithId(customerId, "Priya", "priya@example.com", UserRole.CUSTOMER);
        byte[] webpBytes = validWebpLosslessBytes();

        when(users.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(images.findById(customerId)).thenReturn(Optional.empty());
        when(images.save(any(ProfileImageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        ProfileImageEntity saved = service.upload(customer, null,
                new MockMultipartFile("file", "look.webp", "image/webp", webpBytes));

        assertEquals("image/webp", saved.getContentType());
        assertArrayEquals(webpBytes, saved.getImageData());
    }

    @Test
    void rejectsUnauthorizedAndCrossUserModifications() throws IOException {
        UUID customerAId = UUID.randomUUID();
        UUID customerBId = UUID.randomUUID();
        UUID stylistAId = UUID.randomUUID();
        UUID stylistBId = UUID.randomUUID();
        UserEntity customerA = userWithId(customerAId, "Customer A", "a@example.com", UserRole.CUSTOMER);
        UserEntity stylistA = userWithId(stylistAId, "Stylist A", "sa@example.com", UserRole.DESIGNER);
        MockMultipartFile validFile = new MockMultipartFile("file", "a.png", "image/png", validImageBytes("png"));

        ResponseStatusException unauth = assertThrows(ResponseStatusException.class,
                () -> service.upload(null, customerAId, validFile));
        assertEquals(HttpStatus.UNAUTHORIZED, unauth.getStatusCode());

        ResponseStatusException crossCustomer = assertThrows(ResponseStatusException.class,
                () -> service.upload(customerA, customerBId, validFile));
        assertEquals(HttpStatus.FORBIDDEN, crossCustomer.getStatusCode());

        ResponseStatusException crossCustomerDelete = assertThrows(ResponseStatusException.class,
                () -> service.delete(customerA, customerBId));
        assertEquals(HttpStatus.FORBIDDEN, crossCustomerDelete.getStatusCode());

        ResponseStatusException crossStylist = assertThrows(ResponseStatusException.class,
                () -> service.upload(stylistA, stylistBId, validFile));
        assertEquals(HttpStatus.FORBIDDEN, crossStylist.getStatusCode());

        verify(images, never()).save(any());
        verify(images, never()).deleteById(any());
    }

    @Test
    void adminCanReplaceOrDeleteCustomerOrStylistPhoto() throws IOException {
        UUID adminId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        UserEntity admin = userWithId(adminId, "Admin", "admin@zorevi.in", UserRole.ADMIN);
        UserEntity customer = userWithId(customerId, "Sneha", "sneha@example.com", UserRole.CUSTOMER);
        byte[] pngBytes = validImageBytes("png");

        when(users.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(images.findById(customerId)).thenReturn(Optional.empty());
        when(images.save(any(ProfileImageEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        ProfileImageEntity saved = service.upload(admin, customerId,
                new MockMultipartFile("file", "admin-set.png", "image/png", pngBytes));
        assertEquals(customerId, saved.getUserId());

        service.delete(admin, customerId);
        verify(images).deleteById(customerId);
    }

    @Test
    void rejectsOversizedSpoofedOrEmptyUploads() throws IOException {
        UUID customerId = UUID.randomUUID();
        UserEntity customer = userWithId(customerId, "Kavya", "kavya@example.com", UserRole.CUSTOMER);

        MockMultipartFile empty = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);
        assertEquals(HttpStatus.BAD_REQUEST,
                assertThrows(ResponseStatusException.class, () -> service.upload(customer, null, empty)).getStatusCode());

        MockMultipartFile tooLarge = new MockMultipartFile("file", "huge.png", "image/png",
                new byte[5 * 1024 * 1024 + 1]);
        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE,
                assertThrows(ResponseStatusException.class, () -> service.upload(customer, null, tooLarge)).getStatusCode());

        when(users.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        MockMultipartFile spoofedExe = new MockMultipartFile("file", "evil.png", "image/png",
                "MZ\u0090\u0000not-a-png".getBytes(StandardCharsets.US_ASCII));
        assertEquals(HttpStatus.BAD_REQUEST,
                assertThrows(ResponseStatusException.class, () -> service.upload(customer, null, spoofedExe)).getStatusCode());

        MockMultipartFile mismatchedMime = new MockMultipartFile("file", "real.png", "image/jpeg",
                validImageBytes("png"));
        assertEquals(HttpStatus.BAD_REQUEST,
                assertThrows(ResponseStatusException.class, () -> service.upload(customer, null, mismatchedMime)).getStatusCode());
    }

    @Test
    void missingImageThrowsNotFound() {
        UUID missingId = UUID.randomUUID();
        when(images.findById(missingId)).thenReturn(Optional.empty());
        ResponseStatusException notFound = assertThrows(ResponseStatusException.class, () -> service.get(missingId));
        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());
    }

    @Test
    void publicUrlAndBatchPublicUrlsUseVersionedMetadataWithoutLoadingBlobs() {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();
        Instant tsA = Instant.ofEpochMilli(1797165000123L);
        Instant tsB = Instant.ofEpochMilli(1797165000456L);

        ProfileImageRepository.ProfileImageVersion versionA = versionProjection(userA, tsA);
        ProfileImageRepository.ProfileImageVersion versionB = versionProjection(userB, tsB);

        when(images.findVersionByUserId(userA)).thenReturn(Optional.of(versionA));
        when(images.findVersionsByUserIdIn(List.of(userA, userB))).thenReturn(List.of(versionA, versionB));

        assertEquals("/api/profile/image/" + userA + "?v=1797165000123", service.publicUrl(userA));
        assertNull(service.publicUrl(null));

        Map<UUID, String> batch = service.publicUrls(List.of(userA, userB));
        assertEquals("/api/profile/image/" + userA + "?v=1797165000123", batch.get(userA));
        assertEquals("/api/profile/image/" + userB + "?v=1797165000456", batch.get(userB));
        assertTrue(service.publicUrls(List.of()).isEmpty());

        verify(images, never()).findById(any());
        verify(images, never()).findAllById(any());
    }

    private static UserEntity userWithId(UUID id, String name, String email, UserRole role) {
        UserEntity user = new UserEntity(name, email, "$2a$10$hash", Instant.now(), role);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    private static ProfileImageRepository.ProfileImageVersion versionProjection(UUID userId, Instant updatedAt) {
        return new ProfileImageRepository.ProfileImageVersion() {
            @Override public UUID getUserId() { return userId; }
            @Override public Instant getUpdatedAt() { return updatedAt; }
        };
    }

    private static byte[] validImageBytes(String format) throws IOException {
        BufferedImage img = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, format, out);
        return out.toByteArray();
    }

    private static byte[] validWebpLosslessBytes() {
        // Minimal 26-byte RIFF WEBP VP8L container (1x1 lossless, padded to even chunk size)
        byte[] vp8l = new byte[26];
        System.arraycopy("RIFF".getBytes(StandardCharsets.US_ASCII), 0, vp8l, 0, 4);
        vp8l[4] = 18; // 26 - 8
        System.arraycopy("WEBP".getBytes(StandardCharsets.US_ASCII), 0, vp8l, 8, 4);
        System.arraycopy("VP8L".getBytes(StandardCharsets.US_ASCII), 0, vp8l, 12, 4);
        vp8l[16] = 5;
        vp8l[20] = 0x2F; // VP8L signature byte
        vp8l[21] = 0; // width = 1 + 0 = 1, height = 1
        vp8l[22] = 0;
        vp8l[23] = 0;
        vp8l[24] = 0;
        return vp8l;
    }
}
