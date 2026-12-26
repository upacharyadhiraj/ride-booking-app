package com.ride.dto.driver;

import com.ride.entity.Vehicle;
import com.ride.enums.VehicleType;

public record VehicleResponse(
    int id,
    String vehicleNo,
    VehicleType vehicleType,
    String model,
    String color
) {
    public static VehicleResponse from(Vehicle vehicle) {
        if (vehicle == null) {
            return null;
        }
        return new VehicleResponse(
            vehicle.getId(),
            vehicle.getVehicleNo(),
            vehicle.getVehicleType(),
            vehicle.getModel(),
            vehicle.getColor()
        );
    }
}
