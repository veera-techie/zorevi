package com.zorevi.customer.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.zorevi.customer.entity.CustomerAddressEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerAddressRepository extends JpaRepository<CustomerAddressEntity, UUID> {
    List<CustomerAddressEntity> findAllByUserIdOrderByCreatedAtAsc(UUID userId);
    Optional<CustomerAddressEntity> findByIdAndUserId(UUID id, UUID userId);
}
