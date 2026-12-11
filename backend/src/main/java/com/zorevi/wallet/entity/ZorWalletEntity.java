package com.zorevi.wallet.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="zor_wallets")
public class ZorWalletEntity {
    @Id
    @Column(name="user_id")
    private UUID userId;
    @Column(nullable=false,precision=12,scale=2)
    private BigDecimal balance=BigDecimal.ZERO;
    @Column(name="updated_at",nullable=false)
    private Instant updatedAt;
    protected ZorWalletEntity(){}
    public ZorWalletEntity(UUID userId,Instant now){this.userId=userId;this.updatedAt=now;}
    public UUID getUserId(){return userId;}
    public BigDecimal getBalance(){return balance==null?BigDecimal.ZERO:balance;}
    public void credit(BigDecimal amount,Instant now){balance=getBalance().add(amount);updatedAt=now;}
    public void debit(BigDecimal amount,Instant now){balance=getBalance().subtract(amount);updatedAt=now;}
    public Instant getUpdatedAt(){return updatedAt;}
}
