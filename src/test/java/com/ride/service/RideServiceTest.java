package com.ride.service;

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
import com.ride.enums.VehicleType;
import com.ride.exception.InvalidOperationException;
import com.ride.repository.BookingRepository;
import com.ride.repository.DriverRepository;
import com.ride.repository.RideRepository;
import com.ride.repository.TransactionRepository;
import com.ride.repository.UserRepository;
import com.ride.security.AuthenticatedPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RideServiceTest {

    @Mock
    private RideRepository rideRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private DriverRepository driverRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private TransactionRepository transactionRepository;
    @Mock
    private FareService fareService;

    @InjectMocks
    private RideService rideService;

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    private void authenticate(int id, Role role) {
        AuthenticatedPrincipal principal = new AuthenticatedPrincipal(id, "Test", "t@example.com", "hash", role);
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities())
        );
    }

    @Test
    void acceptRide_setsRideAcceptedAndDriverBusy() {
        authenticate(20, Role.DRIVER);
        User user = new User();
        user.setId(10);
        user.setName("Passenger");

        Driver driver = new Driver();
        driver.setId(20);
        driver.setName("Driver");
        driver.setDriverStatus(DriverStatus.AVAILABLE);

        Ride ride = new Ride();
        ride.setId(100);
        ride.setRideCode("RIDE-12345678");
        ride.setUser(user);
        ride.setDriver(driver);
        ride.setVehicleType(VehicleType.MINI);
        ride.setRideStatus(RideStatus.REQUESTED);

        when(rideRepository.findById(100)).thenReturn(Optional.of(ride));
        when(driverRepository.findById(20)).thenReturn(Optional.of(driver));
        when(bookingRepository.findByRide_Id(100)).thenReturn(Optional.empty());
        when(rideRepository.save(any(Ride.class))).thenAnswer(inv -> inv.getArgument(0));
        when(driverRepository.save(any(Driver.class))).thenAnswer(inv -> inv.getArgument(0));

        RideResponse response = rideService.acceptRide(100);

        assertThat(response.rideStatus()).isEqualTo(RideStatus.ACCEPTED);
        assertThat(driver.getDriverStatus()).isEqualTo(DriverStatus.BUSY);
    }

    @Test
    void cancelRide_throwsWhenAlreadyCompleted() {
        authenticate(10, Role.USER);
        User user = new User();
        user.setId(10);
        Ride ride = new Ride();
        ride.setId(101);
        ride.setUser(user);
        ride.setRideStatus(RideStatus.COMPLETED);

        when(rideRepository.findById(101)).thenReturn(Optional.of(ride));

        assertThatThrownBy(() -> rideService.cancelRide(101, "Changed mind"))
            .isInstanceOf(InvalidOperationException.class)
            .hasMessageContaining("Completed rides cannot be cancelled");
    }

    @Test
    void completeRide_storesFinalFareAndFreesDriver() {
        authenticate(20, Role.DRIVER);
        User user = new User();
        user.setId(10);
        user.setName("Passenger");

        Driver driver = new Driver();
        driver.setId(20);
        driver.setName("Driver");
        driver.setDriverStatus(DriverStatus.BUSY);

        Ride ride = new Ride();
        ride.setId(102);
        ride.setRideCode("RIDE-87654321");
        ride.setUser(user);
        ride.setDriver(driver);
        ride.setDistanceKm(10.0);
        ride.setVehicleType(VehicleType.SEDAN);
        ride.setEstimatedFare(200.0);
        ride.setRideStatus(RideStatus.IN_PROGRESS);

        when(rideRepository.findById(102)).thenReturn(Optional.of(ride));
        when(fareService.computeFareAmount(10.0, VehicleType.SEDAN)).thenReturn(200.0);
        when(bookingRepository.findByRide_Id(102)).thenReturn(Optional.empty());
        when(driverRepository.save(any(Driver.class))).thenAnswer(inv -> inv.getArgument(0));
        when(rideRepository.save(any(Ride.class))).thenAnswer(inv -> inv.getArgument(0));

        RideResponse response = rideService.completeRide(102);

        assertThat(response.rideStatus()).isEqualTo(RideStatus.COMPLETED);
        assertThat(response.finalFare()).isEqualTo(200.0);
        assertThat(response.completedAt()).isNotNull();
        assertThat(driver.getDriverStatus()).isEqualTo(DriverStatus.AVAILABLE);
    }

    @Test
    void cancelRide_syncsBookingCancelledAndTransactionFailed() {
        authenticate(10, Role.USER);
        User user = new User();
        user.setId(10);
        user.setName("Passenger");

        Ride ride = new Ride();
        ride.setId(103);
        ride.setRideCode("RIDE-99990000");
        ride.setUser(user);
        ride.setVehicleType(VehicleType.MINI);
        ride.setRideStatus(RideStatus.REQUESTED);

        Booking booking = new Booking();
        booking.setId(50);
        booking.setRide(ride);
        booking.setUser(user);
        booking.setBookingStatus(BookingStatus.CONFIRMED);

        Transaction tx = new Transaction();
        tx.setId(70);
        tx.setBooking(booking);
        tx.setUser(user);
        tx.setPaymentStatus(PaymentStatus.PENDING);

        when(rideRepository.findById(103)).thenReturn(Optional.of(ride));
        when(bookingRepository.findByRide_Id(103)).thenReturn(Optional.of(booking));
        when(transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(50)).thenReturn(Optional.of(tx));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));
        when(rideRepository.save(any(Ride.class))).thenAnswer(inv -> inv.getArgument(0));

        RideResponse response = rideService.cancelRide(103, "Change of plans");

        assertThat(response.rideStatus()).isEqualTo(RideStatus.CANCELLED);
        assertThat(booking.getBookingStatus()).isEqualTo(BookingStatus.CANCELLED);
        assertThat(tx.getPaymentStatus()).isEqualTo(PaymentStatus.FAILED);
    }
}
