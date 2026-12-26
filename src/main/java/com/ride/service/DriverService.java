package com.ride.service;

import com.ride.dto.common.PageResponse;
import com.ride.dto.driver.DriverResponse;
import com.ride.dto.driver.DriverUpdateRequest;
import com.ride.dto.driver.VehicleRequest;
import com.ride.dto.ride.RideResponse;
import com.ride.entity.Driver;
import com.ride.entity.Vehicle;
import com.ride.enums.DriverStatus;
import com.ride.enums.RideStatus;
import com.ride.enums.Role;
import com.ride.enums.VehicleType;
import com.ride.exception.DuplicateResourceException;
import com.ride.exception.InvalidOperationException;
import com.ride.exception.ResourceNotFoundException;
import com.ride.exception.UnauthorizedActionException;
import com.ride.repository.DriverRepository;
import com.ride.repository.RideRepository;
import com.ride.repository.VehicleRepository;
import com.ride.security.AuthenticatedPrincipal;
import com.ride.security.SecurityUtils;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DriverService {

    private static final Logger log = LoggerFactory.getLogger(DriverService.class);

    private final DriverRepository driverRepository;
    private final VehicleRepository vehicleRepository;
    private final RideRepository rideRepository;

    public DriverService(
        DriverRepository driverRepository,
        VehicleRepository vehicleRepository,
        RideRepository rideRepository
    ) {
        this.driverRepository = driverRepository;
        this.vehicleRepository = vehicleRepository;
        this.rideRepository = rideRepository;
    }

    @Transactional(readOnly = true)
    public DriverResponse getMyProfile() {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return DriverResponse.from(findDriverOrThrow(principal.getId()));
    }

    @Transactional(readOnly = true)
    public DriverResponse getDriverById(int driverId) {
        return DriverResponse.from(findDriverOrThrow(driverId));
    }

    @Transactional(readOnly = true)
    public PageResponse<DriverResponse> getAvailableDrivers(VehicleType vehicleType, Pageable pageable) {
        Page<Driver> drivers = vehicleType != null
            ? driverRepository.findByDriverStatusAndVehicle_VehicleType(DriverStatus.AVAILABLE, vehicleType, pageable)
            : driverRepository.findByDriverStatus(DriverStatus.AVAILABLE, pageable);
        return PageResponse.from(drivers.map(DriverResponse::from));
    }

    @Transactional
    public DriverResponse updateMyProfile(DriverUpdateRequest request) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return updateDriverInternal(principal.getId(), request);
    }

    @Transactional
    public DriverResponse updateDriver(int driverId, DriverUpdateRequest request) {
        ensureSelfOrAdmin(driverId);
        return updateDriverInternal(driverId, request);
    }

    @Transactional
    public DriverResponse updateMyAvailability(DriverStatus status) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return updateAvailabilityInternal(principal.getId(), status);
    }

    @Transactional
    public DriverResponse updateAvailability(int driverId, DriverStatus status) {
        ensureSelfOrAdmin(driverId);
        return updateAvailabilityInternal(driverId, status);
    }

    @Transactional(readOnly = true)
    public PageResponse<RideResponse> getMyRideHistory(Pageable pageable) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        return PageResponse.from(rideRepository.findByDriver_Id(principal.getId(), pageable).map(RideResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<DriverResponse> getAllDrivers(Pageable pageable) {
        return PageResponse.from(driverRepository.findAll(pageable).map(DriverResponse::from));
    }

    public Driver findDriverOrThrow(int driverId) {
        return driverRepository.findById(driverId)
            .orElseThrow(() -> new ResourceNotFoundException("Driver not found with id: " + driverId));
    }

    private DriverResponse updateDriverInternal(int driverId, DriverUpdateRequest request) {
        Driver driver = findDriverOrThrow(driverId);
        driver.setName(request.name().trim());
        driver.setContactNo(request.contactNo());

        if (request.vehicle() != null) {
            VehicleRequest vReq = request.vehicle();
            String normalizedNo = vReq.vehicleNo().trim().toUpperCase();
            if (vehicleRepository.existsByVehicleNoIgnoreCaseAndDriver_IdNot(normalizedNo, driverId)) {
                throw new DuplicateResourceException("Vehicle number already registered: " + normalizedNo);
            }
            Vehicle vehicle = driver.getVehicle();
            if (vehicle == null) {
                vehicle = new Vehicle();
                vehicle.setDriver(driver);
                driver.setVehicle(vehicle);
            }
            vehicle.setVehicleNo(normalizedNo);
            vehicle.setVehicleType(vReq.vehicleType());
            vehicle.setModel(trimOrNull(vReq.model()));
            vehicle.setColor(trimOrNull(vReq.color()));
        }

        Driver saved = driverRepository.save(driver);
        log.info("Updated driver profile id={}", saved.getId());
        return DriverResponse.from(saved);
    }

    private DriverResponse updateAvailabilityInternal(int driverId, DriverStatus status) {
        Driver driver = findDriverOrThrow(driverId);
        if (status == DriverStatus.OFFLINE && rideRepository.existsByDriver_IdAndRideStatusIn(
            driverId, List.of(RideStatus.ACCEPTED, RideStatus.IN_PROGRESS)
        )) {
            throw new InvalidOperationException("Cannot go OFFLINE while assigned to an active ride");
        }
        driver.setDriverStatus(status);
        Driver saved = driverRepository.save(driver);
        log.info("Updated driver id={} status={}", saved.getId(), saved.getDriverStatus());
        return DriverResponse.from(saved);
    }

    private void ensureSelfOrAdmin(int targetDriverId) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        boolean isAdmin = principal.getRole() == Role.ADMIN;
        boolean isSelfDriver = principal.getRole() == Role.DRIVER && principal.getId() == targetDriverId;
        if (!isAdmin && !isSelfDriver) {
            throw new UnauthorizedActionException("You are not allowed to modify another driver's profile");
        }
    }

    private String trimOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
