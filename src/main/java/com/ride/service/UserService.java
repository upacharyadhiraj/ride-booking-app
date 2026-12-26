package com.ride.service;

import com.ride.dto.common.PageResponse;
import com.ride.dto.ride.RideResponse;
import com.ride.dto.user.UserResponse;
import com.ride.dto.user.UserUpdateRequest;
import com.ride.entity.User;
import com.ride.enums.Role;
import com.ride.exception.ResourceNotFoundException;
import com.ride.exception.UnauthorizedActionException;
import com.ride.repository.RideRepository;
import com.ride.repository.UserRepository;
import com.ride.security.AuthenticatedPrincipal;
import com.ride.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final RideRepository rideRepository;

    public UserService(UserRepository userRepository, RideRepository rideRepository) {
        this.userRepository = userRepository;
        this.rideRepository = rideRepository;
    }

    @Transactional(readOnly = true)
    public UserResponse getMyProfile() {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return UserResponse.from(findUserOrThrow(principal.getId()));
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(int userId) {
        ensureSelfOrAdmin(userId);
        return UserResponse.from(findUserOrThrow(userId));
    }

    @Transactional
    public UserResponse updateMyProfile(UserUpdateRequest request) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return updateUserInternal(principal.getId(), request);
    }

    @Transactional
    public UserResponse updateUser(int userId, UserUpdateRequest request) {
        ensureSelfOrAdmin(userId);
        return updateUserInternal(userId, request);
    }

    @Transactional(readOnly = true)
    public PageResponse<RideResponse> getUserRideHistory(int userId, Pageable pageable) {
        ensureSelfOrAdmin(userId);
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User not found with id: " + userId);
        }
        Page<RideResponse> page = rideRepository.findByUser_Id(userId, pageable).map(RideResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<RideResponse> getMyRideHistory(Pageable pageable) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return getUserRideHistory(principal.getId(), pageable);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getAllUsers(Pageable pageable) {
        return PageResponse.from(userRepository.findAll(pageable).map(UserResponse::from));
    }

    public User findUserOrThrow(int userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }

    private UserResponse updateUserInternal(int userId, UserUpdateRequest request) {
        User user = findUserOrThrow(userId);
        user.setName(request.name().trim());
        user.setContactNo(request.contactNo());
        User saved = userRepository.save(user);
        log.info("Updated profile for user id={}", saved.getId());
        return UserResponse.from(saved);
    }

    private void ensureSelfOrAdmin(int targetUserId) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        boolean isAdmin = principal.getRole() == Role.ADMIN;
        boolean isSelfUser = principal.getRole() == Role.USER && principal.getId() == targetUserId;
        if (!isAdmin && !isSelfUser) {
            throw new UnauthorizedActionException("You are not allowed to access another user's profile");
        }
    }
}
