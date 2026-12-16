package com.zorevi.designer.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
public class DesignerProfilePhotoStorage {
    private static final long MAX_SIZE = 5L * 1024 * 1024;
    private final Path root;

    public DesignerProfilePhotoStorage(@Value("${zorevi.upload-dir:./data/designer-applications}") String uploadDirectory) {
        this.root = Path.of(uploadDirectory).toAbsolutePath().normalize().resolve("profile-photos").normalize();
    }

    public String save(UUID owner, MultipartFile upload) throws IOException {
        if (upload == null || upload.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a profile photo.");
        }
        if (upload.getSize() > MAX_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile photos must be 5 MB or smaller.");
        }
        String original = upload.getOriginalFilename() == null ? "" : upload.getOriginalFilename();
        int separator = Math.max(original.lastIndexOf('/'), original.lastIndexOf('\\'));
        original = original.substring(separator + 1);
        int extensionIndex = original.lastIndexOf('.');
        String extension = extensionIndex < 0 ? "" : original.substring(extensionIndex + 1).toLowerCase(Locale.ROOT);
        String contentType = upload.getContentType() == null ? "" : upload.getContentType().toLowerCase(Locale.ROOT);
        boolean validType = (extension.equals("jpg") || extension.equals("jpeg")) && contentType.equals("image/jpeg")
                || extension.equals("png") && contentType.equals("image/png")
                || extension.equals("webp") && contentType.equals("image/webp");
        if (!validType) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, and WEBP profile photos are allowed.");
        }

        String key = owner + "/" + UUID.randomUUID() + "." + extension;
        Path target = pathFor(key);
        Files.createDirectories(target.getParent());
        try (InputStream input = upload.getInputStream()) {
            Files.copy(input, target);
        } catch (IOException exception) {
            Files.deleteIfExists(target);
            throw exception;
        }
        return key;
    }

    public Path resolve(String key, UUID owner) {
        Path path = pathForOwner(key, owner);
        if (!Files.isRegularFile(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile photo not found.");
        }
        return path;
    }

    public void delete(String key, UUID owner) throws IOException {
        Files.deleteIfExists(pathForOwner(key, owner));
    }

    public boolean isManagedKey(String key, UUID owner) {
        if (key == null) return false;
        String[] parts = key.split("/", -1);
        if (parts.length != 2) return false;
        try {
            UUID keyOwner = UUID.fromString(parts[0]);
            String filename = parts[1];
            int extensionIndex = filename.lastIndexOf('.');
            if (extensionIndex < 1) return false;
            UUID.fromString(filename.substring(0, extensionIndex));
            String extension = filename.substring(extensionIndex + 1).toLowerCase(Locale.ROOT);
            return (owner == null || owner.equals(keyOwner))
                    && (extension.equals("jpg") || extension.equals("jpeg") || extension.equals("png") || extension.equals("webp"));
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    public String existingPublicUrl(UUID owner, String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            return null;
        }
        if (isManagedKeyFormat(storageKey, owner)) {
            if (!isManagedKey(storageKey, owner)) {
                return null;
            }
            Path path = pathFor(storageKey);
            return Files.isRegularFile(path) ? publicUrl(owner, storageKey) : null;
        }
        return storageKey;
    }

    public static String publicUrl(UUID owner, String storageKey) {
        if (storageKey != null && isManagedKeyFormat(storageKey, owner)) {
            String filename = storageKey.substring(storageKey.lastIndexOf('/') + 1);
            String version = filename.substring(0, filename.lastIndexOf('.'));
            return "/api/catalog/personal-stylists/" + owner + "/profile-photo?v=" + version;
        }
        return storageKey;
    }

    private Path pathForOwner(String key, UUID owner) {
        if (!isManagedKey(key, owner)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile photo not found.");
        }
        return pathFor(key);
    }

    private Path pathFor(String key) {
        Path path = root.resolve(key).normalize();
        if (!path.startsWith(root)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile photo not found.");
        }
        return path;
    }

    public static boolean isManagedKeyFormat(String key, UUID owner) {
        if (key == null || owner == null) return false;
        String[] parts = key.split("/", -1);
        if (parts.length != 2) return false;
        try {
            if (!UUID.fromString(parts[0]).equals(owner)) return false;
            String filename = parts[1];
            int extensionIndex = filename.lastIndexOf('.');
            if (extensionIndex < 1) return false;
            UUID.fromString(filename.substring(0, extensionIndex));
            String extension = filename.substring(extensionIndex + 1).toLowerCase(Locale.ROOT);
            return extension.equals("jpg") || extension.equals("jpeg") || extension.equals("png") || extension.equals("webp");
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
