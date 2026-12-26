package com.ride.controller;

import com.ride.dto.common.ApiResponse;
import com.ride.dto.common.PageResponse;
import com.ride.dto.ride.RideResponse;
import com.ride.dto.user.UserResponse;
import com.ride.dto.user.UserUpdateRequest;
import com.ride.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> getMyProfile() {
        return ApiResponse.ok(userService.getMyProfile());
    }

    @PutMapping("/me")
    public ApiResponse<UserResponse> updateMyProfile(@Valid @RequestBody UserUpdateRequest request) {
        return ApiResponse.ok("Profile updated successfully", userService.updateMyProfile(request));
    }

    @GetMapping("/me/rides")
    public ApiResponse<PageResponse<RideResponse>> getMyRides(
        @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(userService.getMyRideHistory(pageable));
    }

    @GetMapping("/{id}")
    public ApiResponse<UserResponse> getUserById(@PathVariable int id) {
        return ApiResponse.ok(userService.getUserById(id));
    }

    @PutMapping("/{id}")
    public ApiResponse<UserResponse> updateUser(
        @PathVariable int id,
        @Valid @RequestBody UserUpdateRequest request
    ) {
        return ApiResponse.ok("User updated successfully", userService.updateUser(id, request));
    }

    @GetMapping("/{id}/rides")
    public ApiResponse<PageResponse<RideResponse>> getUserRides(
        @PathVariable int id,
        @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(userService.getUserRideHistory(id, pageable));
    }
}
