package com.zorevi.user.repository;

import java.util.List;
import java.util.UUID;

import com.zorevi.user.entity.AuthChallengeEntity;
import com.zorevi.user.entity.AuthChallengeEntity.Purpose;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthChallengeRepository extends JpaRepository<AuthChallengeEntity, UUID> {
    List<AuthChallengeEntity> findTop5ByUserIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(UUID userId, Purpose purpose);
}
