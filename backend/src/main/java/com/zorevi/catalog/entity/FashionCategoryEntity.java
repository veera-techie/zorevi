package com.zorevi.catalog.entity;

import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "fashion_categories")
public class FashionCategoryEntity {
    @Id @Column(nullable = false, length = 80) private String id;
    @Column(nullable = false, length = 160) private String name;
    @Column(nullable = false, unique = true, length = 100) private String slug;
    @Column(length = 1000) private String description;
    @Column(nullable = false) private boolean active = true;
    @Column(name = "sort_order", nullable = false) private int sortOrder;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    protected FashionCategoryEntity() {}
    public FashionCategoryEntity(String id, String name, String slug, String description, boolean active, int sortOrder) {
        this.id=id; this.name=name; this.slug=slug; this.description=description; this.active=active; this.sortOrder=sortOrder; this.createdAt=Instant.now(); this.updatedAt=this.createdAt;
    }
    public void update(String name, String slug, String description, boolean active, int sortOrder) { this.name=name; this.slug=slug; this.description=description; this.active=active; this.sortOrder=sortOrder; this.updatedAt=Instant.now(); }
    public String getId(){return id;} public String getName(){return name;} public String getSlug(){return slug;} public String getDescription(){return description;} public boolean isActive(){return active;} public int getSortOrder(){return sortOrder;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
