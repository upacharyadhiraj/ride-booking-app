package com.ride.dto.ride;

import jakarta.validation.constraints.Size;

public record RideActionReasonRequest(
    @Size(max = 255, message = "Reason must not exceed 255 characters")
    String reason
) {}
