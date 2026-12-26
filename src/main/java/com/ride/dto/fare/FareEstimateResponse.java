package com.ride.dto.fare;

import com.ride.enums.VehicleType;

public record FareEstimateResponse(
    String source,
    String destination,
    VehicleType vehicleType,
    double distanceKm,
    String distanceMethod,
    double baseFare,
    double perKmRate,
    double estimatedFare
) {}
