package com.ride.repository;

import com.ride.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VehicleRepository extends JpaRepository<Vehicle, Integer> {
    Optional<Vehicle> findByVehicleNoIgnoreCase(String vehicleNo);
    boolean existsByVehicleNoIgnoreCase(String vehicleNo);
    boolean existsByVehicleNoIgnoreCaseAndDriver_IdNot(String vehicleNo, int driverId);
}
