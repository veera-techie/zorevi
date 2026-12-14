package com.zorevi.user.repository;

import java.util.Optional;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<UserEntity, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from UserEntity u where u.id = :id")
    Optional<UserEntity> findByIdForUpdate(@Param("id") UUID id);
    interface PublicDesignerIdentity {
        UUID getId();
        String getDesignerCode();
    }

    @Query("select u.id as id, u.designerCode as designerCode from UserEntity u join u.roles role where u.id in :ids and role = :role")
    List<PublicDesignerIdentity> findPublicDesignerIdentities(
            @Param("ids") Collection<UUID> ids,
            @Param("role") UserRole role);

    @org.springframework.data.jpa.repository.Query("select count(distinct u) from UserEntity u join u.roles role where role = :role")
    long countByRolesContaining(@org.springframework.data.repository.query.Param("role") com.zorevi.user.entity.UserRole role);

    @Query("select count(u) from UserEntity u where size(u.roles) = 1 and :role member of u.roles")
    long countWithExclusiveRole(@Param("role") UserRole role);
    Optional<UserEntity> findByEmail(String email);
    Optional<UserEntity> findByUsername(String username);
    Optional<UserEntity> findByDesignerCode(String designerCode);
    boolean existsByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByCustomerCode(String customerCode);
    boolean existsByDesignerCode(String designerCode);
}
