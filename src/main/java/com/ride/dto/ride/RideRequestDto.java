package com.ride.dto.ride;

import com.ride.enums.VehicleType;
import jakarta.validation.constraints.*;

public record RideRequestDto(
    @NotBlank(message = "Pickup source location is required")
    @Size(max = 200, message = "Source must not exceed 200 characters")
    String source,

    @NotBlank(message = "Destination location is required")
    @Size(max = 200, message = "Destination must not exceed 200 characters")
    String destination,

    @DecimalMin(value = "-90.0", message = "Invalid pickup latitude")
    @DecimalMax(value = "90.0", message = "Invalid pickup latitude")
    Double pickupLat,

    @DecimalMin(value = "-180.0", message = "Invalid pickup longitude")
    @DecimalMax(value = "180.0", message = "Invalid pickup longitude")
    Double pickupLng,

    @DecimalMin(value = "-90.0", message = "Invalid dropoff latitude")
    @DecimalMax(value = "90.0", message = "Invalid dropoff latitude")
    Double dropoffLat,

    @DecimalMin(value = "-180.0", message = "Invalid dropoff longitude")
    @DecimalMax(value = "180.0", message = "Invalid dropoff longitude")
    Double dropoffLng,

    @NotNull(message = "Vehicle type is required")
    VehicleType vehicleType,

    // Optional: if true, assigns the first available matching driver automatically.
    Boolean autoAssignDriver
) {}
