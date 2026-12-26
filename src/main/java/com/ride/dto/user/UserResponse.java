package com.ride.dto.user;

import com.ride.entity.User;
import com.ride.enums.Role;

import java.time.Instant;

public record UserResponse(
    int id,
    String name,
    String email,
    long contactNo,
    Role role,
    Instant createdAt,
    Instant updatedAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getContactNo(),
            user.getRole(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }
}
