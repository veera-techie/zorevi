package com.zorevi.designer.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity @Table(name="personal_stylist_services")
public class DesignerServiceEntity {
    @Id @Column(nullable=false) private UUID id;
    @Column(name="personal_stylist_id",nullable=false) private UUID designerId;
    @Column(nullable=false,length=180) private String name;
    @Column(name="category_id",length=80) private String categoryId;
    @Column(name="category_name",nullable=false,length=160) private String categoryName;
    @Column(length=2000) private String description;
    @Column(nullable=false,precision=12,scale=2) private BigDecimal price;
    @Column(name="duration_minutes",nullable=false) private int durationMinutes;
    @Column(nullable=false) private boolean active;
    @Column(name="created_at",nullable=false) private Instant createdAt;
    @Column(name="updated_at",nullable=false) private Instant updatedAt;
    protected DesignerServiceEntity(){}
    public DesignerServiceEntity(UUID designerId,String name,String categoryId,String categoryName,String description,BigDecimal price,int durationMinutes,boolean active){this.id=UUID.randomUUID();this.designerId=designerId;this.name=name;this.categoryId=categoryId;this.categoryName=categoryName;this.description=description;this.price=price;this.durationMinutes=durationMinutes;this.active=active;this.createdAt=Instant.now();this.updatedAt=this.createdAt;}
    public void update(String name,String categoryId,String categoryName,String description,BigDecimal price,int durationMinutes,boolean active){this.name=name;this.categoryId=categoryId;this.categoryName=categoryName;this.description=description;this.price=price;this.durationMinutes=durationMinutes;this.active=active;this.updatedAt=Instant.now();}
    public UUID getId(){return id;} public UUID getDesignerId(){return designerId;} public String getName(){return name;} public String getCategoryId(){return categoryId;} public String getCategoryName(){return categoryName;} public String getDescription(){return description;} public BigDecimal getPrice(){return price;} public int getDurationMinutes(){return durationMinutes;} public boolean isActive(){return active;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
