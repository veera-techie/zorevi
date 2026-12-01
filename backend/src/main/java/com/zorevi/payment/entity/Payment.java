package com.zorevi.payment.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@Entity
@Table(name = "payments")
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long customerId;

    @Column(length = 64)
    private String bookingReference;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(precision = 12, scale = 2)
    private BigDecimal amountReceived;

    @Column(nullable = false, length = 40)
    private String paymentMethod;

    @Column(nullable = false, length = 40)
    private String paymentStatus;

    private LocalDateTime createdAt;

    @Column(length = 32)
    private String clearanceStatus;

    @Column(length = 160)
    private String payerName;

    @Column(length = 160)
    private String paymentReference;

    @Column(length = 160)
    private String transactionReference;

    @Column(length = 120)
    private String bankName;

    @Column(length = 160)
    private String remitterName;

    @Column(length = 32)
    private String receivedBy;

    @Column(length = 16)
    private String instrumentType;

    @Column(length = 100)
    private String instrumentNumber;

    private LocalDate instrumentDate;
    private LocalDateTime clearedAt;

    @PrePersist
    void setDefaultsBeforeInsert() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (paymentStatus == null || paymentStatus.isBlank()) {
            paymentStatus = "PENDING";
        }
    }
}
