package com.zorevi.wallet.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="zor_wallet_transactions")
public class ZorWalletTransactionEntity {
    @Id @GeneratedValue(strategy=GenerationType.UUID)
    private UUID id;
    @Column(name="user_id",nullable=false)
    private UUID userId;
    @Column(name="booking_reference",length=64)
    private String bookingReference;
    @Column(name="transaction_type",nullable=false,length=24)
    private String transactionType;
    @Column(nullable=false,precision=12,scale=2)
    private BigDecimal amount;
    @Column(name="balance_after",nullable=false,precision=12,scale=2)
    private BigDecimal balanceAfter;
    @Column(length=500)
    private String description;
    @Column(name="created_at",nullable=false)
    private Instant createdAt;
    protected ZorWalletTransactionEntity(){}
    public ZorWalletTransactionEntity(UUID userId,String bookingReference,String transactionType,BigDecimal amount,BigDecimal balanceAfter,String description){
        this.userId=userId;this.bookingReference=bookingReference;this.transactionType=transactionType;
        this.amount=amount;this.balanceAfter=balanceAfter;this.description=description;this.createdAt=Instant.now();
    }
}
