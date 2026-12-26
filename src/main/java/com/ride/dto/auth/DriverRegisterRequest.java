package com.ride.dto.auth;

import com.ride.dto.driver.VehicleRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record DriverRegisterRequest(
    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    String name,

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 150, message = "Email must not exceed 150 characters")
    String email,

    @NotBlank(message = "Password is required")
    @Pattern(
        regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[*&%$#@!+=]).{8,20}$",
        message = "Password must be 8-20 chars and include uppercase, lowercase, digit, and special character"
    )
    String password,

    @NotNull(message = "Contact number is required")
    @Min(value = 1000000000L, message = "Contact number must be a valid 10-digit number")
    @Max(value = 9999999999L, message = "Contact number must be a valid 10-digit number")
    Long contactNo,

    @NotNull(message = "Vehicle details are required")
    @Valid
    VehicleRequest vehicle
) {}
