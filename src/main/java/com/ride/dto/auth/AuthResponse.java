package com.ride.dto.auth;

import com.ride.enums.Role;

public record AuthResponse(
    String token,
    String tokenType,
    long expiresInMs,
    int id,
    String name,
    String email,
    Role role
) {
    public AuthResponse(String token, long expiresInMs, int id, String name, String email, Role role) {
        this(token, "Bearer", expiresInMs, id, name, email, role);
    }
}
