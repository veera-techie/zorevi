package com.zorevi.payment.service;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import com.zorevi.payment.entity.Customer;
import com.zorevi.payment.entity.Payment;
import com.zorevi.payment.entity.PaymentReceipt;
import com.zorevi.payment.repository.CustomerRepository;
import com.zorevi.payment.repository.PaymentReceiptRepository;
import com.zorevi.payment.repository.PaymentRepository;
import org.junit.jupiter.api.Test;

class PaymentReceiptServiceTest {
    @Test
    void generateReceiptUsesTenCharacterSuffixAndRetriesOnCollision() {
        PaymentRepository paymentRepository = mock(PaymentRepository.class);
        CustomerRepository customerRepository = mock(CustomerRepository.class);
        PaymentReceiptRepository receiptRepository = mock(PaymentReceiptRepository.class);

        Payment payment = new Payment();
        payment.setId(42L);
        payment.setCustomerId(7L);
        payment.setAmount(new BigDecimal("500.00"));
        payment.setPaymentMethod("UPI");
        payment.setPaymentStatus("SUCCESS");
        payment.setTransactionReference("DEMO-TXN-ABCDE12345");

        Customer customer = new Customer();
        customer.setId(7L);
        customer.setFullName("Priya Sharma");
        customer.setEmail("priya@example.com");
        customer.setMobileNumber("+91 90000 00000");

        when(paymentRepository.findById(42L)).thenReturn(Optional.of(payment));
        when(receiptRepository.findByPaymentId(42L)).thenReturn(Optional.empty());
        when(customerRepository.findById(7L)).thenReturn(Optional.of(customer));
        when(receiptRepository.existsByReceiptNumber(anyString())).thenReturn(true, false);
        when(receiptRepository.save(any(PaymentReceipt.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentReceiptService service = new PaymentReceiptService(paymentRepository, customerRepository, receiptRepository);
        PaymentReceipt receipt = service.generateReceipt(42L);

        assertTrue(receipt.getReceiptNumber().matches("^RCT-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        verify(receiptRepository, times(2)).existsByReceiptNumber(anyString());
    }
}
