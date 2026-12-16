package com.zorevi.profile.image.service;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.logging.Level;
import java.util.logging.Logger;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import com.zorevi.profile.image.entity.ProfileImageEntity;
import com.zorevi.profile.image.repository.ProfileImageRepository;
import com.zorevi.designer.entity.DesignerProfileEntity;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.service.DesignerProfilePhotoStorage;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import com.zorevi.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileImageService {
    private static final Logger LOGGER = Logger.getLogger(ProfileImageService.class.getName());
    private static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final int MAX_DIMENSION = 10_000;
    private static final long MAX_PIXELS = 40_000_000L;

    private final ProfileImageRepository images;
    private final UserRepository users;
    private final DesignerProfileRepository designerProfiles;
    private final DesignerProfilePhotoStorage legacyPhotos;

    public ProfileImageService(ProfileImageRepository images, UserRepository users,
            DesignerProfileRepository designerProfiles, DesignerProfilePhotoStorage legacyPhotos) {
        this.images = images;
        this.users = users;
        this.designerProfiles = designerProfiles;
        this.legacyPhotos = legacyPhotos;
    }

    @Transactional(transactionManager = "transactionManager")
    public ProfileImageEntity upload(UserEntity actor, UUID requestedUserId, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a profile image.");
        }
        if (upload.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Profile images must be 5 MB or smaller.");
        }

        UserEntity target = authorizedTarget(actor, requestedUserId);
        byte[] content;
        try {
            content = upload.getBytes();
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The profile image could not be read.", exception);
        }
        String contentType = validatedContentType(upload.getContentType(), content);
        String filename = safeFilename(upload.getOriginalFilename(), contentType);

        if (target.getRoles().contains(UserRole.PERSONAL_STYLIST)) clearLegacyDesignerImage(target.getId());
        ProfileImageEntity image = images.findById(target.getId())
                .orElseGet(() -> new ProfileImageEntity(target.getId(), content, contentType, filename, Instant.now()));
        image.replace(content, contentType, filename, Instant.now());
        return images.save(image);
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public ProfileImageEntity get(UUID userId) {
        return images.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile image not found."));
    }

    @Transactional(transactionManager = "transactionManager")
    public void delete(UserEntity actor, UUID requestedUserId) {
        UserEntity target = authorizedTarget(actor, requestedUserId);
        images.deleteById(target.getId());
        if (target.getRoles().contains(UserRole.PERSONAL_STYLIST)) clearLegacyDesignerImage(target.getId());
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public String publicUrl(UUID userId) {
        if (userId == null) return null;
        return images.findVersionByUserId(userId)
                .map(version -> versionedUrl(userId, version.getUpdatedAt()))
                .orElse(null);
    }

    @Transactional(transactionManager = "transactionManager", readOnly = true)
    public Map<UUID, String> publicUrls(Collection<UUID> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, String> result = new HashMap<>();
        for (ProfileImageRepository.ProfileImageVersion version : images.findVersionsByUserIdIn(userIds)) {
            result.put(version.getUserId(), versionedUrl(version.getUserId(), version.getUpdatedAt()));
        }
        return result;
    }

    public static String versionedUrl(UUID userId, Instant updatedAt) {
        return "/api/profile/image/" + userId + "?v=" + updatedAt.toEpochMilli();
    }

    private UserEntity authorizedTarget(UserEntity actor, UUID requestedUserId) {
        if (actor == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to change a profile image.");
        }
        UUID targetId = requestedUserId == null ? actor.getId() : requestedUserId;
        boolean isAdmin = actor.getRoles().contains(UserRole.ADMIN);
        if (!isAdmin && !actor.getId().equals(targetId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own profile image.");
        }

        UserEntity target = users.findByIdForUpdate(targetId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        boolean supportedRole = target.getRoles().contains(UserRole.CUSTOMER)
                || target.getRoles().contains(UserRole.PERSONAL_STYLIST);
        if (!supportedRole || (!isAdmin && !target.getId().equals(actor.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A customer or personal stylist account is required.");
        }
        return target;
    }

    private String validatedContentType(String declaredType, byte[] content) {
        String normalized = declaredType == null ? "" : declaredType.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        boolean jpeg = normalized.equals("image/jpeg") && startsWith(content, 0xFF, 0xD8, 0xFF) && isDecodable(content);
        boolean png = normalized.equals("image/png")
                && startsWith(content, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A) && isDecodable(content);
        boolean webp = normalized.equals("image/webp") && isValidWebp(content);
        if (jpeg) return "image/jpeg";
        if (png) return "image/png";
        if (webp) return "image/webp";
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "The uploaded file must be a valid JPEG, PNG, or WebP image with a matching MIME type.");
    }

    private boolean isDecodable(byte[] content) {
        try (ImageInputStream stream = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
            if (stream == null) return false;
            Iterator<ImageReader> readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) return false;
            ImageReader reader = readers.next();
            try {
                reader.setInput(stream, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (!validDimensions(width, height)) return false;
                BufferedImage decoded = reader.read(0);
                return decoded != null;
            } finally {
                reader.dispose();
            }
        } catch (IOException exception) {
            return false;
        }
    }

    private boolean isValidWebp(byte[] data) {
        if (data.length < 20 || !matchesAscii(data, 0, "RIFF") || !matchesAscii(data, 8, "WEBP")) return false;
        long riffSize = unsignedInt32(data, 4);
        if (riffSize < 12 || riffSize != data.length - 8L) return false;

        int offset = 12;
        while (offset + 8 <= data.length) {
            String chunk = new String(data, offset, 4, java.nio.charset.StandardCharsets.US_ASCII);
            long chunkSize = unsignedInt32(data, offset + 4);
            long payload = offset + 8L;
            long end = payload + chunkSize;
            if (end > data.length || chunkSize > Integer.MAX_VALUE) return false;
            int start = (int) payload;
            int size = (int) chunkSize;
            if (chunk.equals("VP8X") && size >= 10) {
                int width = 1 + unsignedInt24(data, start + 4);
                int height = 1 + unsignedInt24(data, start + 7);
                return validDimensions(width, height);
            }
            if (chunk.equals("VP8L") && size >= 5 && (data[start] & 0xFF) == 0x2F) {
                int b1 = data[start + 1] & 0xFF;
                int b2 = data[start + 2] & 0xFF;
                int b3 = data[start + 3] & 0xFF;
                int b4 = data[start + 4] & 0xFF;
                int width = 1 + b1 + ((b2 & 0x3F) << 8);
                int height = 1 + ((b2 & 0xC0) >> 6) + (b3 << 2) + ((b4 & 0x0F) << 10);
                return validDimensions(width, height);
            }
            if (chunk.equals("VP8 ") && size >= 10 && (data[start + 3] & 0xFF) == 0x9D
                    && (data[start + 4] & 0xFF) == 0x01 && (data[start + 5] & 0xFF) == 0x2A) {
                int width = (data[start + 6] & 0xFF) | ((data[start + 7] & 0x3F) << 8);
                int height = (data[start + 8] & 0xFF) | ((data[start + 9] & 0x3F) << 8);
                return validDimensions(width, height);
            }
            offset = (int) (end + (chunkSize & 1));
        }
        return false;
    }

    private boolean validDimensions(int width, int height) {
        return width > 0 && height > 0 && width <= MAX_DIMENSION && height <= MAX_DIMENSION
                && (long) width * height <= MAX_PIXELS;
    }

    private boolean startsWith(byte[] data, int... signature) {
        if (data.length < signature.length) return false;
        for (int i = 0; i < signature.length; i++) {
            if ((data[i] & 0xFF) != signature[i]) return false;
        }
        return true;
    }

    private boolean matchesAscii(byte[] data, int offset, String expected) {
        return offset + expected.length() <= data.length
                && expected.equals(new String(data, offset, expected.length(), java.nio.charset.StandardCharsets.US_ASCII));
    }

    private long unsignedInt32(byte[] data, int offset) {
        return (data[offset] & 0xFFL) | ((data[offset + 1] & 0xFFL) << 8)
                | ((data[offset + 2] & 0xFFL) << 16) | ((data[offset + 3] & 0xFFL) << 24);
    }

    private int unsignedInt24(byte[] data, int offset) {
        return (data[offset] & 0xFF) | ((data[offset + 1] & 0xFF) << 8) | ((data[offset + 2] & 0xFF) << 16);
    }

    private String safeFilename(String originalFilename, String contentType) {
        String supplied = originalFilename == null ? "" : originalFilename;
        int separator = Math.max(supplied.lastIndexOf('/'), supplied.lastIndexOf('\\'));
        String filename = supplied.substring(separator + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (filename.isBlank()) filename = "profile-image" + extension(contentType);
        if (filename.length() > 255) filename = filename.substring(filename.length() - 255);
        return filename;
    }

    private String extension(String contentType) {
        return switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            default -> ".webp";
        };
    }

    private void clearLegacyDesignerImage(UUID userId) {
        DesignerProfileEntity profile = designerProfiles.findById(userId).orElse(null);
        if (profile == null || profile.getProfileImagePath() == null) return;
        String oldPath = profile.getProfileImagePath();
        profile.updateProfileImagePath(null, Instant.now());
        designerProfiles.save(profile);
        if (!legacyPhotos.isManagedKey(oldPath, userId)) return;
        Runnable deleteLegacyPhoto = () -> {
            try {
                legacyPhotos.delete(oldPath, userId);
            } catch (IOException exception) {
                LOGGER.log(Level.SEVERE, "Could not remove a legacy designer profile image for " + userId, exception);
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteLegacyPhoto.run();
                }
            });
        } else {
            deleteLegacyPhoto.run();
        }
    }
}
