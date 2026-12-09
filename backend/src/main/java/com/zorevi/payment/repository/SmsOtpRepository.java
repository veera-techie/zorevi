
package com.zorevi.payment.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.zorevi.payment.entity.SmsOtp;

public interface SmsOtpRepository
        extends JpaRepository<SmsOtp, Long> {

    Optional<SmsOtp> findTopByCustomerIdOrderByIdDesc(
            Long customerId);

}
