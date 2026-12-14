package com.zorevi.profile.image.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "profile_images")
public class ProfileImageEntity {
    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "image_data", nullable = false, columnDefinition = "bytea")
    private byte[] imageData;

    @Column(name = "content_type", nullable = false, length = 32)
    private String contentType;

    @Column(nullable = false, length = 255)
    private String filename;

    @Column(name = "file_size", nullable = false)
    private int fileSize;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ProfileImageEntity() {}

    public ProfileImageEntity(UUID userId, byte[] imageData, String contentType, String filename, Instant updatedAt) {
        this.userId = userId;
        replace(imageData, contentType, filename, updatedAt);
    }

    public void replace(byte[] imageData, String contentType, String filename, Instant updatedAt) {
        this.imageData = imageData.clone();
        this.contentType = contentType;
        this.filename = filename;
        this.fileSize = imageData.length;
        this.updatedAt = updatedAt;
    }

    public UUID getUserId() { return userId; }
    public byte[] getImageData() { return imageData.clone(); }
    public String getContentType() { return contentType; }
    public String getFilename() { return filename; }
    public int getFileSize() { return fileSize; }
    public Instant getUpdatedAt() { return updatedAt; }
}
