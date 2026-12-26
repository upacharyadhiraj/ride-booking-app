package com.ride.dto.booking;

import com.ride.enums.TransactionType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record BookingCreateRequest(
    @NotNull(message = "Ride ID is required")
    @Positive(message = "Ride ID must be positive")
    Integer rideId,

    @NotNull(message = "Payment method is required")
    TransactionType paymentMethod,

    @Size(max = 255, message = "Notes must not exceed 255 characters")
    String notes
) {}
