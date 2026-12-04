package com.zorevi.catalog.entity;

import java.math.BigDecimal;
import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "fashion_hubs")
public class FashionHubEntity {
    @Id @Column(nullable=false,length=80) private String id;
    @Column(nullable=false,length=180) private String name;
    @Column(nullable=false,length=160) private String city;
    @Column(nullable=false,length=1000) private String address;
    @Column(name="image_path",length=1000) private String imagePath;
    @Column(length=2000) private String description;
    @Column(name="opening_hours",length=160) private String openingHours;
    @Column(nullable=false,precision=3,scale=2) private BigDecimal rating;
    @Column(name="review_count",nullable=false) private int reviewCount;
    @Column(name="fashion_store_count",nullable=false) private int fashionStoreCount;
    @Column(name="total_store_count",nullable=false) private int totalStoreCount;
    @Column(name="amenities_json",nullable=false,columnDefinition="text") private String amenitiesJson;
    @Column(name="stores_json",nullable=false,columnDefinition="text") private String storesJson;
    @Column(name="meeting_points_json",nullable=false,columnDefinition="text") private String meetingPointsJson;
    @Column(name="latitude") private Double latitude;
    @Column(name="longitude") private Double longitude;
    @Column(nullable=false) private boolean active;
    @Column(name="created_at",nullable=false) private Instant createdAt;
    @Column(name="updated_at",nullable=false) private Instant updatedAt;
    protected FashionHubEntity() {}
    public FashionHubEntity(String id,String name,String city,String address,String imagePath,String description,String openingHours,BigDecimal rating,int reviewCount,int fashionStoreCount,int totalStoreCount,String amenitiesJson,String storesJson,String meetingPointsJson,Double latitude,Double longitude,boolean active){this.id=id;this.name=name;this.city=city;this.address=address;this.imagePath=imagePath;this.description=description;this.openingHours=openingHours;this.rating=rating;this.reviewCount=reviewCount;this.fashionStoreCount=fashionStoreCount;this.totalStoreCount=totalStoreCount;this.amenitiesJson=amenitiesJson;this.storesJson=storesJson;this.meetingPointsJson=meetingPointsJson;this.latitude=latitude;this.longitude=longitude;this.active=active;this.createdAt=Instant.now();this.updatedAt=this.createdAt;}
    public void update(String name,String city,String address,String imagePath,String description,String openingHours,BigDecimal rating,int reviewCount,int fashionStoreCount,int totalStoreCount,String amenitiesJson,String storesJson,String meetingPointsJson,Double latitude,Double longitude,boolean active){this.name=name;this.city=city;this.address=address;this.imagePath=imagePath;this.description=description;this.openingHours=openingHours;this.rating=rating;this.reviewCount=reviewCount;this.fashionStoreCount=fashionStoreCount;this.totalStoreCount=totalStoreCount;this.amenitiesJson=amenitiesJson;this.storesJson=storesJson;this.meetingPointsJson=meetingPointsJson;this.latitude=latitude;this.longitude=longitude;this.active=active;this.updatedAt=Instant.now();}
    public String getId(){return id;} public String getName(){return name;} public String getCity(){return city;} public String getAddress(){return address;} public String getImagePath(){return imagePath;} public String getDescription(){return description;} public String getOpeningHours(){return openingHours;} public BigDecimal getRating(){return rating;} public int getReviewCount(){return reviewCount;} public int getFashionStoreCount(){return fashionStoreCount;} public int getTotalStoreCount(){return totalStoreCount;} public String getAmenitiesJson(){return amenitiesJson;} public String getStoresJson(){return storesJson;} public String getMeetingPointsJson(){return meetingPointsJson;} public Double getLatitude(){return latitude;} public Double getLongitude(){return longitude;} public boolean isActive(){return active;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
