package com.ride.dto.driver;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record DriverUpdateRequest(
    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    String name,

    @NotNull(message = "Contact number is required")
    @Min(value = 1000000000L, message = "Contact number must be a valid 10-digit number")
    @Max(value = 9999999999L, message = "Contact number must be a valid 10-digit number")
    Long contactNo,

    @Valid
    VehicleRequest vehicle
) {}
