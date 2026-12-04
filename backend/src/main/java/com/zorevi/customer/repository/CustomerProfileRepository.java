package com.zorevi.customer.repository;

import java.util.UUID;

import com.zorevi.customer.entity.CustomerProfileEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerProfileRepository extends JpaRepository<CustomerProfileEntity, UUID> {
}
