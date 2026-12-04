package com.zorevi.auth.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class AccountEmailService {
    private final JavaMailSender mailSender;
    @Value("${spring.mail.username:}") private String senderEmail;

    public AccountEmailService(JavaMailSender mailSender) { this.mailSender = mailSender; }

    public void sendCode(String recipient, String code, String subject) {
        if (senderEmail == null || senderEmail.isBlank()) {
            throw new IllegalStateException("Account email delivery is not configured. Set SMTP_USERNAME and SMTP_PASSWORD.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(senderEmail);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText("Your Zorevi verification code is " + code + ". It expires in 10 minutes. If you did not request this, ignore this email.");
        mailSender.send(message);
    }
}
