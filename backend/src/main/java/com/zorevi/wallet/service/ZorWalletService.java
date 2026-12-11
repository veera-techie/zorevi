package com.zorevi.wallet.service;

import com.zorevi.wallet.entity.ZorWalletEntity;
import com.zorevi.wallet.entity.ZorWalletTransactionEntity;
import com.zorevi.wallet.repository.ZorWalletRepository;
import com.zorevi.wallet.repository.ZorWalletTransactionRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ZorWalletService {
    private final ZorWalletRepository wallets;
    private final ZorWalletTransactionRepository transactions;

    public ZorWalletService(ZorWalletRepository wallets,ZorWalletTransactionRepository transactions){
        this.wallets=wallets;this.transactions=transactions;
    }

    @Transactional(transactionManager="transactionManager")
    public void credit(UUID userId,String bookingReference,String type,BigDecimal amount,String description){
        if(amount==null||amount.signum()<=0)return;
        ZorWalletEntity wallet=wallets.findById(userId).orElseGet(()->new ZorWalletEntity(userId,Instant.now()));
        wallet.credit(amount,Instant.now());
        wallets.save(wallet);
        transactions.save(new ZorWalletTransactionEntity(userId,bookingReference,type,amount,wallet.getBalance(),description));
    }

    @Transactional(transactionManager="transactionManager")
    public void debit(UUID userId,String bookingReference,BigDecimal amount,String description){
        if(amount==null||amount.signum()<=0)return;
        ZorWalletEntity wallet=wallets.findById(userId).orElseThrow();
        wallet.debit(amount,Instant.now());
        wallets.save(wallet);
        transactions.save(new ZorWalletTransactionEntity(userId,bookingReference,"PAYOUT",amount.negate(),wallet.getBalance(),description));
    }
}
