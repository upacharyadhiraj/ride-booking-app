package com.ride.repository;

import com.ride.entity.Driver;
import com.ride.enums.DriverStatus;
import com.ride.enums.VehicleType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DriverRepository extends JpaRepository<Driver, Integer> {
    Optional<Driver> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Page<Driver> findByDriverStatus(DriverStatus status, Pageable pageable);
    Page<Driver> findByDriverStatusAndVehicle_VehicleType(DriverStatus status, VehicleType vehicleType, Pageable pageable);
    Optional<Driver> findFirstByDriverStatusAndVehicle_VehicleTypeOrderByIdAsc(DriverStatus status, VehicleType vehicleType);
}
