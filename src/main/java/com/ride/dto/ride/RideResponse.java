package com.ride.dto.ride;

import com.ride.entity.Driver;
import com.ride.entity.Ride;
import com.ride.entity.Vehicle;
import com.ride.enums.RideStatus;
import com.ride.enums.VehicleType;

import java.time.Instant;

public record RideResponse(
    int id,
    String rideCode,
    String source,
    String destination,
    Double pickupLat,
    Double pickupLng,
    Double dropoffLat,
    Double dropoffLng,
    double distanceKm,
    VehicleType vehicleType,
    double estimatedFare,
    Double finalFare,
    double fare,
    RideStatus rideStatus,
    String rejectionReason,
    String cancellationReason,
    int userId,
    String userName,
    Integer driverId,
    String driverName,
    String vehicleNo,
    Instant createdAt,
    Instant updatedAt,
    Instant completedAt,
    Instant cancelledAt
) {
    public static RideResponse from(Ride ride) {
        Driver driver = ride.getDriver();
        Vehicle vehicle = driver != null ? driver.getVehicle() : null;
        return new RideResponse(
            ride.getId(),
            ride.getRideCode(),
            ride.getSource(),
            ride.getDestination(),
            ride.getPickupLat(),
            ride.getPickupLng(),
            ride.getDropoffLat(),
            ride.getDropoffLng(),
            ride.getDistanceKm(),
            ride.getVehicleType(),
            ride.getEstimatedFare(),
            ride.getFinalFare(),
            ride.getFare(),
            ride.getRideStatus(),
            ride.getRejectionReason(),
            ride.getCancellationReason(),
            ride.getUser().getId(),
            ride.getUser().getName(),
            driver != null ? driver.getId() : null,
            driver != null ? driver.getName() : null,
            vehicle != null ? vehicle.getVehicleNo() : null,
            ride.getCreatedAt(),
            ride.getUpdatedAt(),
            ride.getCompletedAt(),
            ride.getCancelledAt()
        );
    }
}
