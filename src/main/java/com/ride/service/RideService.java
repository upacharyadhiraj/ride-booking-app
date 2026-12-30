package com.ride.service;

import com.ride.dto.common.PageResponse;
import com.ride.dto.ride.RideRequestDto;
import com.ride.dto.ride.RideResponse;
import com.ride.entity.Booking;
import com.ride.entity.Driver;
import com.ride.entity.Ride;
import com.ride.entity.Transaction;
import com.ride.entity.User;
import com.ride.enums.BookingStatus;
import com.ride.enums.DriverStatus;
import com.ride.enums.PaymentStatus;
import com.ride.enums.RideStatus;
import com.ride.enums.Role;
import com.ride.exception.InvalidOperationException;
import com.ride.exception.ResourceNotFoundException;
import com.ride.exception.UnauthorizedActionException;
import com.ride.repository.BookingRepository;
import com.ride.repository.DriverRepository;
import com.ride.repository.RideRepository;
import com.ride.repository.TransactionRepository;
import com.ride.repository.UserRepository;
import com.ride.security.AuthenticatedPrincipal;
import com.ride.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class RideService {

    private static final Logger log = LoggerFactory.getLogger(RideService.class);

    private final RideRepository rideRepository;
    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final BookingRepository bookingRepository;
    private final TransactionRepository transactionRepository;
    private final FareService fareService;

    public RideService(
        RideRepository rideRepository,
        UserRepository userRepository,
        DriverRepository driverRepository,
        BookingRepository bookingRepository,
        TransactionRepository transactionRepository,
        FareService fareService
    ) {
        this.rideRepository = rideRepository;
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
        this.bookingRepository = bookingRepository;
        this.transactionRepository = transactionRepository;
        this.fareService = fareService;
    }

    @Transactional
    public RideResponse requestRide(RideRequestDto request) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        if (principal.getRole() != Role.USER && principal.getRole() != Role.ADMIN) {
            throw new UnauthorizedActionException("Only passengers can request a ride");
        }
        User user = userRepository.findById(principal.getId())
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + principal.getId()));

        FareService.DistanceResult distance = fareService.calculateDistance(
            request.source(),
            request.destination(),
            request.pickupLat(),
            request.pickupLng(),
            request.dropoffLat(),
            request.dropoffLng()
        );
        double estimatedFare = fareService.computeFareAmount(distance.distanceKm(), request.vehicleType());

        Ride ride = new Ride();
        ride.setRideCode(generateUniqueRideCode());
        ride.setSource(request.source().trim());
        ride.setDestination(request.destination().trim());
        ride.setPickupLat(request.pickupLat());
        ride.setPickupLng(request.pickupLng());
        ride.setDropoffLat(request.dropoffLat());
        ride.setDropoffLng(request.dropoffLng());
        ride.setDistanceKm(distance.distanceKm());
        ride.setVehicleType(request.vehicleType());
        ride.setEstimatedFare(estimatedFare);
        ride.setFare(estimatedFare);
        ride.setRideStatus(RideStatus.REQUESTED);
        ride.setUser(user);

        if (Boolean.TRUE.equals(request.autoAssignDriver())) {
            driverRepository.findFirstByDriverStatusAndVehicle_VehicleTypeOrderByIdAsc(
                DriverStatus.AVAILABLE, request.vehicleType()
            ).ifPresent(ride::setDriver);
        }

        Ride saved = rideRepository.save(ride);
        log.info("Ride requested rideCode={} userId={} driverId={} fare={}",
            saved.getRideCode(), user.getId(), saved.getDriver() != null ? saved.getDriver().getId() : null, estimatedFare);
        return RideResponse.from(saved);
    }

    @Transactional
    public RideResponse assignDriver(int rideId, Integer requestedDriverId) {
        Ride ride = findRideOrThrow(rideId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        ensureRideOwnerOrAdmin(ride, principal);

        if (ride.getRideStatus() != RideStatus.REQUESTED && ride.getRideStatus() != RideStatus.REJECTED) {
            throw new InvalidOperationException("Drivers can only be assigned to REQUESTED or REJECTED rides");
        }

        Driver driver;
        if (requestedDriverId != null) {
            driver = driverRepository.findById(requestedDriverId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver not found with id: " + requestedDriverId));
            if (driver.getDriverStatus() != DriverStatus.AVAILABLE) {
                throw new InvalidOperationException("Driver id=" + requestedDriverId + " is not AVAILABLE");
            }
            if (driver.getVehicle() != null && driver.getVehicle().getVehicleType() != ride.getVehicleType()) {
                throw new InvalidOperationException(
                    "Driver vehicle type (" + driver.getVehicle().getVehicleType()
                        + ") does not match requested ride vehicle type (" + ride.getVehicleType() + ")"
                );
            }
        } else {
            driver = driverRepository.findFirstByDriverStatusAndVehicle_VehicleTypeOrderByIdAsc(
                DriverStatus.AVAILABLE, ride.getVehicleType()
            ).orElseThrow(() -> new InvalidOperationException(
                "No AVAILABLE driver found for vehicle type " + ride.getVehicleType()
            ));
        }

        ride.setDriver(driver);
        ride.setRideStatus(RideStatus.REQUESTED);
        ride.setRejectionReason(null);

        bookingRepository.findByRide_Id(ride.getId()).ifPresent(booking -> {
            booking.setDriver(driver);
            bookingRepository.save(booking);
        });

        Ride saved = rideRepository.save(ride);
        log.info("Assigned driver id={} to rideCode={}", driver.getId(), saved.getRideCode());
        return RideResponse.from(saved);
    }

    @Transactional
    public RideResponse acceptRide(int rideId) {
        Ride ride = findRideOrThrow(rideId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        Driver driver = resolveActingDriver(ride, principal);

        if (ride.getRideStatus() != RideStatus.REQUESTED) {
            throw new InvalidOperationException("Only REQUESTED rides can be accepted");
        }
        if (driver.getDriverStatus() != DriverStatus.AVAILABLE) {
            throw new InvalidOperationException("Driver must be AVAILABLE to accept a ride");
        }

        ride.setDriver(driver);
        ride.setRideStatus(RideStatus.ACCEPTED);
        ride.setRejectionReason(null);

        driver.setDriverStatus(DriverStatus.BUSY);
        driverRepository.save(driver);

        bookingRepository.findByRide_Id(ride.getId()).ifPresent(booking -> {
            booking.setDriver(driver);
            bookingRepository.save(booking);
        });

        Ride saved = rideRepository.save(ride);
        log.info("Driver id={} accepted rideCode={}", driver.getId(), saved.getRideCode());
        return RideResponse.from(saved);
    }

    @Transactional
    public RideResponse rejectRide(int rideId, String reason) {
        Ride ride = findRideOrThrow(rideId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        Driver driver = resolveActingDriver(ride, principal);

        if (ride.getRideStatus() != RideStatus.REQUESTED) {
            throw new InvalidOperationException("Only REQUESTED rides can be rejected");
        }
        if (ride.getDriver() == null) {
            throw new InvalidOperationException("Cannot reject an unassigned ride");
        }

        ride.setRideStatus(RideStatus.REJECTED);
        ride.setRejectionReason(trimOrNull(reason));
        ride.setDriver(null);

        bookingRepository.findByRide_Id(ride.getId()).ifPresent(booking -> {
            booking.setDriver(null);
            bookingRepository.save(booking);
        });

        Ride saved = rideRepository.save(ride);
        log.info("Driver id={} rejected rideCode={} reason={}", driver.getId(), saved.getRideCode(), saved.getRejectionReason());
        return RideResponse.from(saved);
    }

    @Transactional
    public RideResponse startRide(int rideId) {
        Ride ride = findRideOrThrow(rideId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        ensureAssignedDriverOrAdmin(ride, principal);

        if (ride.getRideStatus() != RideStatus.ACCEPTED) {
            throw new InvalidOperationException("Only ACCEPTED rides can be started");
        }

        ride.setRideStatus(RideStatus.IN_PROGRESS);
        Ride saved = rideRepository.save(ride);
        log.info("Ride started rideCode={}", saved.getRideCode());
        return RideResponse.from(saved);
    }

    @Transactional
    public RideResponse completeRide(int rideId) {
        Ride ride = findRideOrThrow(rideId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        ensureAssignedDriverOrAdmin(ride, principal);

        if (ride.getRideStatus() != RideStatus.ACCEPTED && ride.getRideStatus() != RideStatus.IN_PROGRESS) {
            throw new InvalidOperationException("Only ACCEPTED or IN_PROGRESS rides can be completed");
        }

        double finalFare = fareService.computeFareAmount(ride.getDistanceKm(), ride.getVehicleType());
        ride.setFinalFare(finalFare);
        ride.setFare(finalFare);
        ride.setRideStatus(RideStatus.COMPLETED);
        ride.setCompletedAt(Instant.now());

        Driver driver = ride.getDriver();
        if (driver != null) {
            driver.setDriverStatus(DriverStatus.AVAILABLE);
            driverRepository.save(driver);
        }

        bookingRepository.findByRide_Id(ride.getId()).ifPresent(booking -> {
            if (booking.getBookingStatus() != BookingStatus.CANCELLED) {
                booking.setBookingStatus(BookingStatus.COMPLETED);
                booking.setAmount(finalFare);
                bookingRepository.save(booking);
                markBookingTransactionPaid(booking, finalFare);
            }
        });

        Ride saved = rideRepository.save(ride);
        log.info("Ride completed rideCode={} finalFare={}", saved.getRideCode(), finalFare);
        return RideResponse.from(saved);
    }

    @Transactional
    public RideResponse cancelRide(int rideId, String reason) {
        Ride ride = findRideOrThrow(rideId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        ensureParticipantOrAdmin(ride, principal);

        if (ride.getRideStatus() == RideStatus.COMPLETED) {
            throw new InvalidOperationException("Completed rides cannot be cancelled");
        }
        if (ride.getRideStatus() == RideStatus.CANCELLED) {
            throw new InvalidOperationException("Ride is already cancelled");
        }

        RideStatus previous = ride.getRideStatus();
        ride.setRideStatus(RideStatus.CANCELLED);
        ride.setCancellationReason(trimOrNull(reason));
        ride.setCancelledAt(Instant.now());

        Driver driver = ride.getDriver();
        if (driver != null && (previous == RideStatus.ACCEPTED || previous == RideStatus.IN_PROGRESS)) {
            driver.setDriverStatus(DriverStatus.AVAILABLE);
            driverRepository.save(driver);
        }

        bookingRepository.findByRide_Id(ride.getId()).ifPresent(booking -> {
            if (booking.getBookingStatus() != BookingStatus.CANCELLED && booking.getBookingStatus() != BookingStatus.COMPLETED) {
                booking.setBookingStatus(BookingStatus.CANCELLED);
                booking.setCancelledAt(Instant.now());
                bookingRepository.save(booking);
                transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(booking.getId()).ifPresent(tx -> {
                    tx.setPaymentStatus(tx.getPaymentStatus() == PaymentStatus.PAID ? PaymentStatus.REFUNDED : PaymentStatus.FAILED);
                    transactionRepository.save(tx);
                });
            }
        });

        Ride saved = rideRepository.save(ride);
        log.info("Ride cancelled rideCode={} byRole={} id={}", saved.getRideCode(), principal.getRole(), principal.getId());
        return RideResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public RideResponse getRideById(int rideId) {
        Ride ride = findRideOrThrow(rideId);
        ensureParticipantOrAdmin(ride, SecurityUtils.getCurrentPrincipal());
        return RideResponse.from(ride);
    }

    @Transactional(readOnly = true)
    public RideResponse getRideByCode(String rideCode) {
        Ride ride = rideRepository.findByRideCode(rideCode.trim().toUpperCase())
            .orElseThrow(() -> new ResourceNotFoundException("Ride not found with code: " + rideCode));
        ensureParticipantOrAdmin(ride, SecurityUtils.getCurrentPrincipal());
        return RideResponse.from(ride);
    }

    @Transactional(readOnly = true)
    public PageResponse<RideResponse> getMyRideHistory(Pageable pageable) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        Page<Ride> page = switch (principal.getRole()) {
            case USER -> rideRepository.findByUser_Id(principal.getId(), pageable);
            case DRIVER -> rideRepository.findByDriver_Id(principal.getId(), pageable);
            case ADMIN -> rideRepository.findAll(pageable);
        };
        return PageResponse.from(page.map(RideResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<RideResponse> getAllRides(RideStatus status, Pageable pageable) {
        Page<Ride> page = status != null
            ? rideRepository.findByRideStatus(status, pageable)
            : rideRepository.findAll(pageable);
        return PageResponse.from(page.map(RideResponse::from));
    }

    public Ride findRideOrThrow(int rideId) {
        return rideRepository.findById(rideId)
            .orElseThrow(() -> new ResourceNotFoundException("Ride not found with id: " + rideId));
    }

    private Driver resolveActingDriver(Ride ride, AuthenticatedPrincipal principal) {
        if (principal.getRole() == Role.ADMIN) {
            if (ride.getDriver() == null) {
                throw new InvalidOperationException("No driver is currently assigned to this ride");
            }
            return ride.getDriver();
        }
        if (principal.getRole() != Role.DRIVER) {
            throw new UnauthorizedActionException("Only a driver can accept or reject a ride");
        }
        if (ride.getDriver() != null && ride.getDriver().getId() != principal.getId()) {
            throw new UnauthorizedActionException("This ride is assigned to a different driver");
        }
        return driverRepository.findById(principal.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Driver not found with id: " + principal.getId()));
    }

    private void ensureRideOwnerOrAdmin(Ride ride, AuthenticatedPrincipal principal) {
        boolean isAdmin = principal.getRole() == Role.ADMIN;
        boolean isOwner = principal.getRole() == Role.USER && ride.getUser().getId() == principal.getId();
        if (!isAdmin && !isOwner) {
            throw new UnauthorizedActionException("You are not authorized to modify this ride");
        }
    }

    private void ensureAssignedDriverOrAdmin(Ride ride, AuthenticatedPrincipal principal) {
        boolean isAdmin = principal.getRole() == Role.ADMIN;
        boolean isAssignedDriver = principal.getRole() == Role.DRIVER
            && ride.getDriver() != null
            && ride.getDriver().getId() == principal.getId();
        if (!isAdmin && !isAssignedDriver) {
            throw new UnauthorizedActionException("Only the assigned driver or admin can perform this action");
        }
    }

    private void ensureParticipantOrAdmin(Ride ride, AuthenticatedPrincipal principal) {
        boolean isAdmin = principal.getRole() == Role.ADMIN;
        boolean isOwner = principal.getRole() == Role.USER && ride.getUser().getId() == principal.getId();
        boolean isAssignedDriver = principal.getRole() == Role.DRIVER
            && ride.getDriver() != null
            && ride.getDriver().getId() == principal.getId();
        if (!isAdmin && !isOwner && !isAssignedDriver) {
            throw new UnauthorizedActionException("You are not authorized to access this ride");
        }
    }

    private void markBookingTransactionPaid(Booking booking, double amount) {
        transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(booking.getId()).ifPresentOrElse(
            tx -> {
                tx.setAmount(amount);
                tx.setPaymentStatus(PaymentStatus.PAID);
                transactionRepository.save(tx);
            },
            () -> {
                Transaction tx = new Transaction();
                tx.setUser(booking.getUser());
                tx.setBooking(booking);
                tx.setTransactionType(booking.getPaymentMethod());
                tx.setPaymentStatus(PaymentStatus.PAID);
                tx.setAmount(amount);
                transactionRepository.save(tx);
            }
        );
    }

    private String generateUniqueRideCode() {
        String code;
        do {
            code = "RIDE-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        } while (rideRepository.existsByRideCode(code));
        return code;
    }

    private String trimOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
