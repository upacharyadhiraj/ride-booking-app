package com.ride.controller;

import com.ride.dto.common.ApiResponse;
import com.ride.dto.common.PageResponse;
import com.ride.dto.driver.DriverResponse;
import com.ride.dto.driver.DriverStatusUpdateRequest;
import com.ride.dto.driver.DriverUpdateRequest;
import com.ride.dto.ride.RideResponse;
import com.ride.enums.VehicleType;
import com.ride.service.DriverService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {

    private final DriverService driverService;

    public DriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    @GetMapping("/me")
    public ApiResponse<DriverResponse> getMyProfile() {
        return ApiResponse.ok(driverService.getMyProfile());
    }

    @PutMapping("/me")
    public ApiResponse<DriverResponse> updateMyProfile(@Valid @RequestBody DriverUpdateRequest request) {
        return ApiResponse.ok("Driver profile updated successfully", driverService.updateMyProfile(request));
    }

    @PatchMapping("/me/availability")
    public ApiResponse<DriverResponse> updateMyAvailability(@Valid @RequestBody DriverStatusUpdateRequest request) {
        return ApiResponse.ok(
            "Driver availability updated to " + request.status(),
            driverService.updateMyAvailability(request.status())
        );
    }

    @GetMapping("/me/rides")
    public ApiResponse<PageResponse<RideResponse>> getMyRides(
        @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(driverService.getMyRideHistory(pageable));
    }

    @GetMapping("/available")
    public ApiResponse<PageResponse<DriverResponse>> getAvailableDrivers(
        @RequestParam(required = false) VehicleType vehicleType,
        @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ApiResponse.ok(driverService.getAvailableDrivers(vehicleType, pageable));
    }

    @GetMapping("/{id}")
    public ApiResponse<DriverResponse> getDriverById(@PathVariable int id) {
        return ApiResponse.ok(driverService.getDriverById(id));
    }

    @PutMapping("/{id}")
    public ApiResponse<DriverResponse> updateDriver(
        @PathVariable int id,
        @Valid @RequestBody DriverUpdateRequest request
    ) {
        return ApiResponse.ok("Driver updated successfully", driverService.updateDriver(id, request));
    }

    @PatchMapping("/{id}/availability")
    public ApiResponse<DriverResponse> updateAvailability(
        @PathVariable int id,
        @Valid @RequestBody DriverStatusUpdateRequest request
    ) {
        return ApiResponse.ok(
            "Driver availability updated to " + request.status(),
            driverService.updateAvailability(id, request.status())
        );
    }
}
