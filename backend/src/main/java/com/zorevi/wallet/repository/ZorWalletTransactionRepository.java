package com.zorevi.wallet.repository;
import com.zorevi.wallet.entity.ZorWalletTransactionEntity;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ZorWalletTransactionRepository extends JpaRepository<ZorWalletTransactionEntity,UUID>{}
