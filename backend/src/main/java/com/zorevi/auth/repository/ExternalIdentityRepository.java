package com.zorevi.auth.repository;

import java.util.Optional;
import java.util.UUID;

import com.zorevi.auth.entity.ExternalIdentityEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExternalIdentityRepository extends JpaRepository<ExternalIdentityEntity, UUID> {
    Optional<ExternalIdentityEntity> findByProviderAndProviderSubject(String provider, String subject);
    Optional<ExternalIdentityEntity> findByUserIdAndProvider(UUID userId, String provider);
}
