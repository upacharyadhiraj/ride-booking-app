package com.ride.service;

import com.ride.dto.auth.AuthResponse;
import com.ride.dto.auth.DriverRegisterRequest;
import com.ride.dto.auth.LoginRequest;
import com.ride.dto.auth.UserRegisterRequest;
import com.ride.entity.Driver;
import com.ride.entity.User;
import com.ride.entity.Vehicle;
import com.ride.enums.DriverStatus;
import com.ride.enums.Role;
import com.ride.exception.DuplicateResourceException;
import com.ride.exception.InvalidCredentialsException;
import com.ride.repository.DriverRepository;
import com.ride.repository.UserRepository;
import com.ride.repository.VehicleRepository;
import com.ride.security.AuthenticatedPrincipal;
import com.ride.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final VehicleRepository vehicleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
        UserRepository userRepository,
        DriverRepository driverRepository,
        VehicleRepository vehicleRepository,
        PasswordEncoder passwordEncoder,
        AuthenticationManager authenticationManager,
        JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
        this.vehicleRepository = vehicleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse registerUser(UserRegisterRequest request) {
        String email = normalizeEmail(request.email());
        ensureEmailAvailable(email);

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setContactNo(request.contactNo());
        user.setRole(Role.USER);

        User saved = userRepository.save(user);
        log.info("Registered new user id={} email={}", saved.getId(), saved.getEmail());

        AuthenticatedPrincipal principal = new AuthenticatedPrincipal(
            saved.getId(), saved.getName(), saved.getEmail(), saved.getPassword(), saved.getRole()
        );
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, jwtService.getExpirationMs(), saved.getId(), saved.getName(), saved.getEmail(), saved.getRole());
    }

    @Transactional
    public AuthResponse registerDriver(DriverRegisterRequest request) {
        String email = normalizeEmail(request.email());
        ensureEmailAvailable(email);

        String vehicleNo = request.vehicle().vehicleNo().trim().toUpperCase();
        if (vehicleRepository.existsByVehicleNoIgnoreCase(vehicleNo)) {
            throw new DuplicateResourceException("Vehicle number already registered: " + vehicleNo);
        }

        Driver driver = new Driver();
        driver.setName(request.name().trim());
        driver.setEmail(email);
        driver.setPassword(passwordEncoder.encode(request.password()));
        driver.setContactNo(request.contactNo());
        driver.setDriverStatus(DriverStatus.AVAILABLE);
        driver.setRole(Role.DRIVER);

        Vehicle vehicle = new Vehicle();
        vehicle.setVehicleNo(vehicleNo);
        vehicle.setVehicleType(request.vehicle().vehicleType());
        vehicle.setModel(trimOrNull(request.vehicle().model()));
        vehicle.setColor(trimOrNull(request.vehicle().color()));
        driver.setVehicle(vehicle);

        Driver saved = driverRepository.save(driver);
        log.info("Registered new driver id={} email={} vehicleNo={}", saved.getId(), saved.getEmail(), vehicleNo);

        AuthenticatedPrincipal principal = new AuthenticatedPrincipal(
            saved.getId(), saved.getName(), saved.getEmail(), saved.getPassword(), saved.getRole()
        );
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, jwtService.getExpirationMs(), saved.getId(), saved.getName(), saved.getEmail(), saved.getRole());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        try {
            Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
            );
            AuthenticatedPrincipal principal = (AuthenticatedPrincipal) authentication.getPrincipal();
            String token = jwtService.generateToken(principal);
            log.info("Authenticated account id={} role={}", principal.getId(), principal.getRole());
            return new AuthResponse(
                token,
                jwtService.getExpirationMs(),
                principal.getId(),
                principal.getName(),
                principal.getEmail(),
                principal.getRole()
            );
        } catch (BadCredentialsException ex) {
            throw new InvalidCredentialsException("Invalid email or password");
        }
    }

    private void ensureEmailAvailable(String email) {
        if (userRepository.existsByEmailIgnoreCase(email) || driverRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Email is already registered: " + email);
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private String trimOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
