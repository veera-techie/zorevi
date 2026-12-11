package com.zorevi.partner.repository;

import java.util.Optional;
import java.util.UUID;
import com.zorevi.partner.entity.NewsletterSubscriberEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NewsletterSubscriberRepository extends JpaRepository<NewsletterSubscriberEntity, UUID> {
    Optional<NewsletterSubscriberEntity> findByEmailIgnoreCase(String email);
}
