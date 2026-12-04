package com.zorevi.user.repository;

import java.util.Optional;
import java.util.UUID;

import com.zorevi.user.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserEntity, UUID> {
    @org.springframework.data.jpa.repository.Query("select count(distinct u) from UserEntity u join u.roles role where role = :role")
    long countByRolesContaining(@org.springframework.data.repository.query.Param("role") com.zorevi.user.entity.UserRole role);
    Optional<UserEntity> findByEmail(String email);
    Optional<UserEntity> findByUsername(String username);
    Optional<UserEntity> findByDesignerCode(String designerCode);
    boolean existsByEmail(String email);
    boolean existsByUsername(String username);
}
