package com.zorevi.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="user_notifications")
public class UserNotificationEntity {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @Column(name="user_id",nullable=false) private UUID userId;
    @Column(name="notification_type",nullable=false,length=24) private String type;
    @Column(nullable=false,length=180) private String title;
    @Column(nullable=false,length=1000) private String message;
    @Column(length=500) private String link;
    @Column(name="booking_reference",length=64) private String bookingReference;
    @Column(name="read_at") private Instant readAt;
    @Column(name="created_at",nullable=false) private Instant createdAt;
    protected UserNotificationEntity() {}
    public UserNotificationEntity(UUID userId,String type,String title,String message,String link,String bookingReference){this.userId=userId;this.type=type;this.title=title;this.message=message;this.link=link;this.bookingReference=bookingReference;this.createdAt=Instant.now();}
    public void markRead(){if(readAt==null)readAt=Instant.now();}
    public UUID getId(){return id;} public UUID getUserId(){return userId;} public String getType(){return type;} public String getTitle(){return title;} public String getMessage(){return message;} public String getLink(){return link;} public String getBookingReference(){return bookingReference;} public Instant getReadAt(){return readAt;} public Instant getCreatedAt(){return createdAt;}
}
