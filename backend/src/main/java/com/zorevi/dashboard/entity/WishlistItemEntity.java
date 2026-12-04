package com.zorevi.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="customer_wishlist_items")
public class WishlistItemEntity {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @Column(name="customer_id",nullable=false) private UUID customerId;
    @Column(name="item_type",nullable=false,length=24) private String itemType;
    @Column(name="item_id",nullable=false,length=120) private String itemId;
    @Column(name="item_snapshot_json",nullable=false,columnDefinition="text") private String snapshotJson;
    @Column(name="created_at",nullable=false) private Instant createdAt;
    protected WishlistItemEntity() {}
    public WishlistItemEntity(UUID customerId,String type,String itemId,String snapshotJson){this.customerId=customerId;this.itemType=type;this.itemId=itemId;this.snapshotJson=snapshotJson;this.createdAt=Instant.now();}
    public UUID getId(){return id;} public UUID getCustomerId(){return customerId;} public String getItemType(){return itemType;} public String getItemId(){return itemId;} public String getSnapshotJson(){return snapshotJson;} public Instant getCreatedAt(){return createdAt;}
}
