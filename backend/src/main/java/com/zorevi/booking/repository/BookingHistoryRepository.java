package com.zorevi.booking.repository;
import java.util.List; import java.util.UUID; import com.zorevi.booking.entity.BookingHistoryEntity; import org.springframework.data.jpa.repository.JpaRepository;
public interface BookingHistoryRepository extends JpaRepository<BookingHistoryEntity,UUID>{List<BookingHistoryEntity> findAllByBookingIdOrderByCreatedAtAsc(UUID bookingId);}
