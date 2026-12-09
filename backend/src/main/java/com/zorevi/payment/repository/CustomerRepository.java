
package com.zorevi.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.zorevi.payment.entity.Customer;

public interface CustomerRepository
        extends JpaRepository<Customer, Long> {
}
