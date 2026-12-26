package com.ride.dto.ride;

import jakarta.validation.constraints.Positive;

public record RideAssignRequest(
    @Positive(message = "Driver ID must be a positive integer")
    Integer driverId
) {}
