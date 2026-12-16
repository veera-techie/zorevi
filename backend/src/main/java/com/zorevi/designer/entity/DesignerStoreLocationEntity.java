package com.zorevi.designer.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "personal_stylist_store_locations")
public class DesignerStoreLocationEntity {
    @Id
    @Column(nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "mall_key", nullable = false, length = 80)
    private String mallKey;

    @Column(name = "mall_name", nullable = false, length = 180)
    private String mallName;

    @Column(nullable = false, length = 1000)
    private String address;

    @Column(nullable = false, length = 160)
    private String city;

    @Column(name = "fashion_stores", nullable = false)
    private int fashionStores;

    @Column(name = "store_name", length = 180)
    private String storeName;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected DesignerStoreLocationEntity() {}

    public DesignerStoreLocationEntity(UUID userId, String mallKey, String mallName, String address,
            String city, int fashionStores, String storeName, Instant now) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.mallKey = mallKey;
        this.mallName = mallName;
        this.address = address;
        this.city = city;
        this.fashionStores = fashionStores;
        this.storeName = storeName;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getMallKey() { return mallKey; }
    public String getMallName() { return mallName; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public int getFashionStores() { return fashionStores; }
    public String getStoreName() { return storeName; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
