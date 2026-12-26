package com.ride.dto.driver;

import com.ride.enums.VehicleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record VehicleRequest(
    @NotBlank(message = "Vehicle number is required")
    @Pattern(regexp = "^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$", message = "Invalid vehicle number format (e.g., MH12AB1234)")
    String vehicleNo,

    @NotNull(message = "Vehicle type is required")
    VehicleType vehicleType,

    @Size(max = 80, message = "Model must not exceed 80 characters")
    String model,

    @Size(max = 40, message = "Color must not exceed 40 characters")
    String color
) {}
