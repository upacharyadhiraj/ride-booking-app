package com.ride.dto.driver;

import com.ride.enums.DriverStatus;
import jakarta.validation.constraints.NotNull;

public record DriverStatusUpdateRequest(
    @NotNull(message = "Driver status is required")
    DriverStatus status
) {}
