
package com.zorevi.payment.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.zorevi.payment.entity.PaymentReceipt;

public interface PaymentReceiptRepository
        extends JpaRepository<PaymentReceipt, Long> {

    Optional<PaymentReceipt> findByPaymentId(Long paymentId);

    boolean existsByReceiptNumber(String receiptNumber);
}
