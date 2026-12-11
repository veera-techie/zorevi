package com.zorevi.wallet.repository;
import com.zorevi.wallet.entity.ZorWalletEntity;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ZorWalletRepository extends JpaRepository<ZorWalletEntity,UUID>{}
