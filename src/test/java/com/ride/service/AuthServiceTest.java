package com.ride.service;

import com.ride.dto.auth.AuthResponse;
import com.ride.dto.auth.DriverRegisterRequest;
import com.ride.dto.auth.UserRegisterRequest;
import com.ride.dto.driver.VehicleRequest;
import com.ride.entity.Driver;
import com.ride.entity.User;
import com.ride.enums.Role;
import com.ride.enums.VehicleType;
import com.ride.exception.DuplicateResourceException;
import com.ride.repository.DriverRepository;
import com.ride.repository.UserRepository;
import com.ride.repository.VehicleRepository;
import com.ride.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private DriverRepository driverRepository;
    @Mock
    private VehicleRepository vehicleRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    @Test
    void registerUser_hashesPasswordAndReturnsToken() {
        UserRegisterRequest request = new UserRegisterRequest(
            "Alice", "Alice@Example.com", "Strong@123", 9876543210L
        );
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(false);
        when(driverRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("Strong@123")).thenReturn("$2a$10$hashedPassword");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1);
            return u;
        });
        when(jwtService.generateToken(any())).thenReturn("jwt-token");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse response = authService.registerUser(request);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getEmail()).isEqualTo("alice@example.com");
        assertThat(captor.getValue().getPassword()).isEqualTo("$2a$10$hashedPassword");
        assertThat(response.token()).isEqualTo("jwt-token");
        assertThat(response.role()).isEqualTo(Role.USER);
    }

    @Test
    void registerUser_throwsOnDuplicateEmail() {
        UserRegisterRequest request = new UserRegisterRequest(
            "Bob", "bob@example.com", "Strong@123", 9876543210L
        );
        when(userRepository.existsByEmailIgnoreCase("bob@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.registerUser(request))
            .isInstanceOf(DuplicateResourceException.class)
            .hasMessageContaining("already registered");
        verify(userRepository, never()).save(any());
    }

    @Test
    void registerDriver_throwsOnDuplicateVehicleNumber() {
        DriverRegisterRequest request = new DriverRegisterRequest(
            "Raj", "raj@example.com", "Strong@123", 9876543211L,
            new VehicleRequest("MH12AB1234", VehicleType.SEDAN, "Dzire", "White")
        );
        when(userRepository.existsByEmailIgnoreCase("raj@example.com")).thenReturn(false);
        when(driverRepository.existsByEmailIgnoreCase("raj@example.com")).thenReturn(false);
        when(vehicleRepository.existsByVehicleNoIgnoreCase("MH12AB1234")).thenReturn(true);

        assertThatThrownBy(() -> authService.registerDriver(request))
            .isInstanceOf(DuplicateResourceException.class)
            .hasMessageContaining("Vehicle number");
        verify(driverRepository, never()).save(any(Driver.class));
    }
}
