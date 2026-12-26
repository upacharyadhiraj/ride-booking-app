package com.ride.service;

import com.ride.enums.BookingStatus;
import com.ride.enums.RideStatus;
import com.ride.repository.BookingRepository;
import com.ride.repository.DriverRepository;
import com.ride.repository.RideRepository;
import com.ride.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final RideRepository rideRepository;
    private final BookingRepository bookingRepository;

    public AdminService(
        UserRepository userRepository,
        DriverRepository driverRepository,
        RideRepository rideRepository,
        BookingRepository bookingRepository
    ) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
        this.rideRepository = rideRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getSummaryMetrics() {
        Map<String, Long> summary = new LinkedHashMap<>();
        summary.put("totalUsers", userRepository.count());
        summary.put("totalDrivers", driverRepository.count());
        summary.put("totalRides", rideRepository.count());
        summary.put("requestedRides", rideRepository.countByRideStatus(RideStatus.REQUESTED));
        summary.put("acceptedRides", rideRepository.countByRideStatus(RideStatus.ACCEPTED));
        summary.put("completedRides", rideRepository.countByRideStatus(RideStatus.COMPLETED));
        summary.put("cancelledRides", rideRepository.countByRideStatus(RideStatus.CANCELLED));
        summary.put("totalBookings", bookingRepository.count());
        summary.put("confirmedBookings", bookingRepository.countByBookingStatus(BookingStatus.CONFIRMED));
        return summary;
    }
}
