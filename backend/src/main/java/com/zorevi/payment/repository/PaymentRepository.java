package com.zorevi.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.zorevi.payment.entity.Payment;

public interface PaymentRepository
        extends JpaRepository<Payment, Long> {
    boolean existsByTransactionReference(String transactionReference);
}
