package com.ride.repository;

import com.ride.entity.Ride;
import com.ride.enums.RideStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.Optional;

public interface RideRepository extends JpaRepository<Ride, Integer> {
    Optional<Ride> findByRideCode(String rideCode);
    boolean existsByRideCode(String rideCode);
    boolean existsByDriver_IdAndRideStatusIn(int driverId, Collection<RideStatus> statuses);
    Page<Ride> findByUser_Id(int userId, Pageable pageable);
    Page<Ride> findByDriver_Id(int driverId, Pageable pageable);
    Page<Ride> findByRideStatus(RideStatus status, Pageable pageable);
    long countByRideStatus(RideStatus status);
}
