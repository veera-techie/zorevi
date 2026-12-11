package com.zorevi.payment.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@Entity
@Table(name = "payment_receipts", uniqueConstraints =
        @UniqueConstraint(columnNames = "payment_id"))
public class PaymentReceipt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String receiptNumber;

    @Column(name = "payment_id", nullable = false)
    private Long paymentId;

    private Long customerId;

    @Column(length = 160)
    private String customerName;

    @Column(length = 254)
    private String customerEmail;

    @Column(length = 32)
    private String mobileNumber;

    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(length = 32)
    private String paymentMethod;

    @Column(length = 160)
    private String transactionReference;

    private LocalDateTime generatedAt;
}
