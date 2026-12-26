package com.ride.controller;

import com.ride.dto.common.ApiResponse;
import com.ride.dto.common.PageResponse;
import com.ride.dto.ride.RideActionReasonRequest;
import com.ride.dto.ride.RideAssignRequest;
import com.ride.dto.ride.RideRequestDto;
import com.ride.dto.ride.RideResponse;
import com.ride.service.RideService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/rides")
public class RideController {

    private final RideService rideService;

    public RideController(RideService rideService) {
        this.rideService = rideService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RideResponse>> requestRide(@Valid @RequestBody RideRequestDto request) {
        RideResponse ride = rideService.requestRide(request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Ride requested successfully", ride));
    }

    @GetMapping("/history")
    public ApiResponse<PageResponse<RideResponse>> getMyRideHistory(
        @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(rideService.getMyRideHistory(pageable));
    }

    @GetMapping("/code/{rideCode}")
    public ApiResponse<RideResponse> getRideByCode(@PathVariable String rideCode) {
        return ApiResponse.ok(rideService.getRideByCode(rideCode));
    }

    @GetMapping("/{id}")
    public ApiResponse<RideResponse> getRideById(@PathVariable int id) {
        return ApiResponse.ok(rideService.getRideById(id));
    }

    @PostMapping("/{id}/assign")
    public ApiResponse<RideResponse> assignDriver(
        @PathVariable int id,
        @Valid @RequestBody(required = false) RideAssignRequest request
    ) {
        Integer driverId = request != null ? request.driverId() : null;
        return ApiResponse.ok("Driver assigned successfully", rideService.assignDriver(id, driverId));
    }

    @PostMapping("/{id}/accept")
    public ApiResponse<RideResponse> acceptRide(@PathVariable int id) {
        return ApiResponse.ok("Ride accepted", rideService.acceptRide(id));
    }

    @PostMapping("/{id}/reject")
    public ApiResponse<RideResponse> rejectRide(
        @PathVariable int id,
        @Valid @RequestBody(required = false) RideActionReasonRequest request
    ) {
        String reason = request != null ? request.reason() : null;
        return ApiResponse.ok("Ride rejected", rideService.rejectRide(id, reason));
    }

    @PostMapping("/{id}/start")
    public ApiResponse<RideResponse> startRide(@PathVariable int id) {
        return ApiResponse.ok("Ride started", rideService.startRide(id));
    }

    @PostMapping("/{id}/complete")
    public ApiResponse<RideResponse> completeRide(@PathVariable int id) {
        return ApiResponse.ok("Ride completed", rideService.completeRide(id));
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<RideResponse> cancelRide(
        @PathVariable int id,
        @Valid @RequestBody(required = false) RideActionReasonRequest request
    ) {
        String reason = request != null ? request.reason() : null;
        return ApiResponse.ok("Ride cancelled", rideService.cancelRide(id, reason));
    }
}
