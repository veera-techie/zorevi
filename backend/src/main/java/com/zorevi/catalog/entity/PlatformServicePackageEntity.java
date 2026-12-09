package com.zorevi.catalog.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "platform_service_packages")
public class PlatformServicePackageEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(nullable = false, length = 180) private String name;
    @Column(name = "category_name", nullable = false, length = 160) private String categoryName;
    @Column(length = 2000) private String description;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal price;
    @Column(name = "duration_minutes", nullable = false) private int durationMinutes;
    @Column(nullable = false) private boolean active;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected PlatformServicePackageEntity() {}
    public PlatformServicePackageEntity(String name, String categoryName, String description,
            BigDecimal price, int durationMinutes, boolean active) {
        this.name = name; this.categoryName = categoryName; this.description = description;
        this.price = price; this.durationMinutes = durationMinutes; this.active = active;
        this.createdAt = Instant.now(); this.updatedAt = createdAt;
    }
    public void update(String name, String categoryName, String description, BigDecimal price, int durationMinutes, boolean active) {
        this.name = name; this.categoryName = categoryName; this.description = description;
        this.price = price; this.durationMinutes = durationMinutes; this.active = active; this.updatedAt = Instant.now();
    }
    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getCategoryName() { return categoryName; }
    public String getDescription() { return description; }
    public BigDecimal getPrice() { return price; }
    public int getDurationMinutes() { return durationMinutes; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
