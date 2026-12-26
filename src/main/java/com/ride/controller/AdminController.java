package com.ride.controller;

import com.ride.dto.booking.BookingResponse;
import com.ride.dto.common.ApiResponse;
import com.ride.dto.common.PageResponse;
import com.ride.dto.driver.DriverResponse;
import com.ride.dto.ride.RideResponse;
import com.ride.dto.user.UserResponse;
import com.ride.enums.RideStatus;
import com.ride.service.AdminService;
import com.ride.service.BookingService;
import com.ride.service.DriverService;
import com.ride.service.RideService;
import com.ride.service.UserService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final UserService userService;
    private final DriverService driverService;
    private final RideService rideService;
    private final BookingService bookingService;

    public AdminController(
        AdminService adminService,
        UserService userService,
        DriverService driverService,
        RideService rideService,
        BookingService bookingService
    ) {
        this.adminService = adminService;
        this.userService = userService;
        this.driverService = driverService;
        this.rideService = rideService;
        this.bookingService = bookingService;
    }

    @GetMapping("/summary")
    public ApiResponse<Map<String, Long>> getSummary() {
        return ApiResponse.ok(adminService.getSummaryMetrics());
    }

    @GetMapping("/users")
    public ApiResponse<PageResponse<UserResponse>> getAllUsers(
        @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ApiResponse.ok(userService.getAllUsers(pageable));
    }

    @GetMapping("/drivers")
    public ApiResponse<PageResponse<DriverResponse>> getAllDrivers(
        @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ApiResponse.ok(driverService.getAllDrivers(pageable));
    }

    @GetMapping("/rides")
    public ApiResponse<PageResponse<RideResponse>> getAllRides(
        @RequestParam(required = false) RideStatus status,
        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(rideService.getAllRides(status, pageable));
    }

    @GetMapping("/bookings")
    public ApiResponse<PageResponse<BookingResponse>> getAllBookings(
        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(bookingService.getAllBookings(pageable));
    }
}
