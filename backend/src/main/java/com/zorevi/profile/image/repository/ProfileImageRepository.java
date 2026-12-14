package com.zorevi.profile.image.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.zorevi.profile.image.entity.ProfileImageEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProfileImageRepository extends JpaRepository<ProfileImageEntity, UUID> {
    interface ProfileImageVersion {
        UUID getUserId();
        Instant getUpdatedAt();
    }

    @Query("select p.userId as userId, p.updatedAt as updatedAt from ProfileImageEntity p where p.userId = :userId")
    Optional<ProfileImageVersion> findVersionByUserId(@Param("userId") UUID userId);

    @Query("select p.userId as userId, p.updatedAt as updatedAt from ProfileImageEntity p where p.userId in :userIds")
    List<ProfileImageVersion> findVersionsByUserIdIn(@Param("userIds") Collection<UUID> userIds);
}
