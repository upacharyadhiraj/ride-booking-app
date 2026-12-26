package com.ride.dto.driver;

import com.ride.entity.Driver;
import com.ride.enums.DriverStatus;
import com.ride.enums.Role;

import java.time.Instant;

public record DriverResponse(
    int id,
    String name,
    String email,
    long contactNo,
    DriverStatus driverStatus,
    Role role,
    VehicleResponse vehicle,
    Instant createdAt,
    Instant updatedAt
) {
    public static DriverResponse from(Driver driver) {
        return new DriverResponse(
            driver.getId(),
            driver.getName(),
            driver.getEmail(),
            driver.getContactNo(),
            driver.getDriverStatus(),
            driver.getRole(),
            VehicleResponse.from(driver.getVehicle()),
            driver.getCreatedAt(),
            driver.getUpdatedAt()
        );
    }
}
