package com.ride.dto.booking;

import com.ride.enums.BookingStatus;
import jakarta.validation.constraints.NotNull;

public record BookingStatusUpdateRequest(
    @NotNull(message = "Booking status is required")
    BookingStatus status
) {}
