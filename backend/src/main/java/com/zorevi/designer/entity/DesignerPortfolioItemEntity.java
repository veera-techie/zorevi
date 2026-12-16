package com.zorevi.designer.entity;

import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity @Table(name="personal_stylist_portfolio_items")
public class DesignerPortfolioItemEntity {
    @Id @Column(nullable=false) private UUID id;
    @Column(name="personal_stylist_id",nullable=false) private UUID designerId;
    @Column(nullable=false,length=180) private String title;
    @Column(name="category_id",length=80) private String categoryId;
    @Column(name="category_name",nullable=false,length=160) private String categoryName;
    @Column(length=2000) private String description;
    @Column(name="storage_key",nullable=false,length=500) private String storageKey;
    @Column(name="original_filename",nullable=false,length=255) private String originalFilename;
    @Column(name="content_type",nullable=false,length=100) private String contentType;
    @Column(name="file_size",nullable=false) private long fileSize;
    @Column(name="display_order",nullable=false) private int displayOrder;
    @Column(name="created_at",nullable=false) private Instant createdAt;
    protected DesignerPortfolioItemEntity(){}
    public DesignerPortfolioItemEntity(UUID designerId,String title,String categoryId,String categoryName,String description,String storageKey,String originalFilename,String contentType,long fileSize,int displayOrder){this.id=UUID.randomUUID();this.designerId=designerId;this.title=title;this.categoryId=categoryId;this.categoryName=categoryName;this.description=description;this.storageKey=storageKey;this.originalFilename=originalFilename;this.contentType=contentType;this.fileSize=fileSize;this.displayOrder=displayOrder;this.createdAt=Instant.now();}
    public UUID getId(){return id;} public UUID getDesignerId(){return designerId;} public String getTitle(){return title;} public String getCategoryId(){return categoryId;} public String getCategoryName(){return categoryName;} public String getDescription(){return description;} public String getStorageKey(){return storageKey;} public String getOriginalFilename(){return originalFilename;} public String getContentType(){return contentType;} public long getFileSize(){return fileSize;} public int getDisplayOrder(){return displayOrder;} public Instant getCreatedAt(){return createdAt;}
}
