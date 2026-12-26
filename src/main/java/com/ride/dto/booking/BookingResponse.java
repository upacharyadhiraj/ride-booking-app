package com.ride.dto.booking;

import com.ride.entity.Booking;
import com.ride.enums.BookingStatus;
import com.ride.enums.TransactionType;

import java.time.Instant;

public record BookingResponse(
    int id,
    String bookingCode,
    BookingStatus bookingStatus,
    TransactionType paymentMethod,
    double amount,
    String notes,
    int userId,
    String userName,
    Integer driverId,
    String driverName,
    int rideId,
    String rideCode,
    String source,
    String destination,
    Instant confirmedAt,
    Instant cancelledAt,
    Instant createdAt,
    Instant updatedAt
) {
    public static BookingResponse from(Booking booking) {
        return new BookingResponse(
            booking.getId(),
            booking.getBookingCode(),
            booking.getBookingStatus(),
            booking.getPaymentMethod(),
            booking.getAmount(),
            booking.getNotes(),
            booking.getUser().getId(),
            booking.getUser().getName(),
            booking.getDriver() != null ? booking.getDriver().getId() : null,
            booking.getDriver() != null ? booking.getDriver().getName() : null,
            booking.getRide().getId(),
            booking.getRide().getRideCode(),
            booking.getRide().getSource(),
            booking.getRide().getDestination(),
            booking.getConfirmedAt(),
            booking.getCancelledAt(),
            booking.getCreatedAt(),
            booking.getUpdatedAt()
        );
    }
}
