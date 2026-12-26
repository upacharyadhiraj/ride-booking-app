package com.ride.repository;

import com.ride.entity.Booking;
import com.ride.enums.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Integer> {
    Optional<Booking> findByBookingCode(String bookingCode);
    boolean existsByBookingCode(String bookingCode);
    Optional<Booking> findByRide_Id(int rideId);
    boolean existsByRide_Id(int rideId);
    Page<Booking> findByUser_Id(int userId, Pageable pageable);
    Page<Booking> findByDriver_Id(int driverId, Pageable pageable);
    long countByBookingStatus(BookingStatus status);
}
