package com.ride.service;

import com.ride.dto.booking.BookingCreateRequest;
import com.ride.dto.booking.BookingResponse;
import com.ride.dto.booking.TransactionResponse;
import com.ride.dto.common.PageResponse;
import com.ride.entity.Booking;
import com.ride.entity.Ride;
import com.ride.entity.Transaction;
import com.ride.enums.BookingStatus;
import com.ride.enums.DriverStatus;
import com.ride.enums.PaymentStatus;
import com.ride.enums.RideStatus;
import com.ride.enums.Role;
import com.ride.exception.DuplicateResourceException;
import com.ride.exception.InvalidOperationException;
import com.ride.exception.ResourceNotFoundException;
import com.ride.exception.UnauthorizedActionException;
import com.ride.repository.BookingRepository;
import com.ride.repository.DriverRepository;
import com.ride.repository.RideRepository;
import com.ride.repository.TransactionRepository;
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
public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);

    private final BookingRepository bookingRepository;
    private final RideRepository rideRepository;
    private final DriverRepository driverRepository;
    private final TransactionRepository transactionRepository;

    public BookingService(
        BookingRepository bookingRepository,
        RideRepository rideRepository,
        DriverRepository driverRepository,
        TransactionRepository transactionRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.rideRepository = rideRepository;
        this.driverRepository = driverRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public BookingResponse createBooking(BookingCreateRequest request) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        Ride ride = rideRepository.findById(request.rideId())
            .orElseThrow(() -> new ResourceNotFoundException("Ride not found with id: " + request.rideId()));

        if (principal.getRole() != Role.ADMIN && ride.getUser().getId() != principal.getId()) {
            throw new UnauthorizedActionException("You can only create a booking for your own ride");
        }
        if (ride.getRideStatus() == RideStatus.CANCELLED || ride.getRideStatus() == RideStatus.REJECTED) {
            throw new InvalidOperationException("Cannot book a ride in status " + ride.getRideStatus());
        }
        if (bookingRepository.existsByRide_Id(ride.getId())) {
            throw new DuplicateResourceException("A booking already exists for ride id=" + ride.getId());
        }

        Booking booking = new Booking();
        booking.setBookingCode(generateUniqueBookingCode());
        booking.setRide(ride);
        booking.setUser(ride.getUser());
        booking.setDriver(ride.getDriver());
        booking.setPaymentMethod(request.paymentMethod());
        booking.setAmount(ride.getFare());
        booking.setNotes(trimOrNull(request.notes()));
        booking.setBookingStatus(BookingStatus.PENDING);

        Booking saved = bookingRepository.save(booking);
        log.info("Created booking bookingCode={} rideId={} userId={} amount={}",
            saved.getBookingCode(), ride.getId(), ride.getUser().getId(), saved.getAmount());
        return BookingResponse.from(saved);
    }

    @Transactional
    public BookingResponse confirmBooking(int bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        ensureParticipantOrAdmin(booking, SecurityUtils.getCurrentPrincipal());

        if (booking.getBookingStatus() != BookingStatus.PENDING) {
            throw new InvalidOperationException("Only PENDING bookings can be confirmed");
        }
        if (booking.getRide().getRideStatus() == RideStatus.CANCELLED
            || booking.getRide().getRideStatus() == RideStatus.REJECTED) {
            throw new InvalidOperationException("Cannot confirm booking for a " + booking.getRide().getRideStatus() + " ride");
        }

        booking.setBookingStatus(BookingStatus.CONFIRMED);
        booking.setConfirmedAt(Instant.now());
        booking.setDriver(booking.getRide().getDriver());
        booking.setAmount(booking.getRide().getFare());
        Booking saved = bookingRepository.save(booking);

        if (transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(saved.getId()).isEmpty()) {
            Transaction tx = new Transaction();
            tx.setUser(saved.getUser());
            tx.setBooking(saved);
            tx.setTransactionType(saved.getPaymentMethod());
            tx.setPaymentStatus(PaymentStatus.PENDING);
            tx.setAmount(saved.getAmount());
            transactionRepository.save(tx);
        }

        log.info("Confirmed booking bookingCode={}", saved.getBookingCode());
        return BookingResponse.from(saved);
    }

    @Transactional
    public BookingResponse updateBookingStatus(int bookingId, BookingStatus newStatus) {
        return switch (newStatus) {
            case CONFIRMED -> confirmBooking(bookingId);
            case CANCELLED -> cancelBooking(bookingId);
            case COMPLETED -> completeBooking(bookingId);
            case PENDING -> throw new InvalidOperationException("Cannot revert a booking back to PENDING");
        };
    }

    @Transactional
    public BookingResponse cancelBooking(int bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        ensureParticipantOrAdmin(booking, SecurityUtils.getCurrentPrincipal());

        if (booking.getBookingStatus() == BookingStatus.COMPLETED) {
            throw new InvalidOperationException("Completed bookings cannot be cancelled");
        }
        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new InvalidOperationException("Booking is already cancelled");
        }

        booking.setBookingStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(Instant.now());

        Ride ride = booking.getRide();
        if (ride.getRideStatus() != RideStatus.COMPLETED && ride.getRideStatus() != RideStatus.CANCELLED) {
            RideStatus previous = ride.getRideStatus();
            ride.setRideStatus(RideStatus.CANCELLED);
            ride.setCancelledAt(Instant.now());
            ride.setCancellationReason("Booking cancelled");
            rideRepository.save(ride);

            if (ride.getDriver() != null && (previous == RideStatus.ACCEPTED || previous == RideStatus.IN_PROGRESS)) {
                ride.getDriver().setDriverStatus(DriverStatus.AVAILABLE);
                driverRepository.save(ride.getDriver());
            }
        }

        transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(booking.getId()).ifPresent(tx -> {
            tx.setPaymentStatus(tx.getPaymentStatus() == PaymentStatus.PAID ? PaymentStatus.REFUNDED : PaymentStatus.FAILED);
            transactionRepository.save(tx);
        });

        Booking saved = bookingRepository.save(booking);
        log.info("Cancelled booking bookingCode={}", saved.getBookingCode());
        return BookingResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(int bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        ensureParticipantOrAdmin(booking, SecurityUtils.getCurrentPrincipal());
        return BookingResponse.from(booking);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingByCode(String bookingCode) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode.trim().toUpperCase())
            .orElseThrow(() -> new ResourceNotFoundException("Booking not found with code: " + bookingCode));
        ensureParticipantOrAdmin(booking, SecurityUtils.getCurrentPrincipal());
        return BookingResponse.from(booking);
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> getMyBookings(Pageable pageable) {
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        Page<Booking> page = switch (principal.getRole()) {
            case USER -> bookingRepository.findByUser_Id(principal.getId(), pageable);
            case DRIVER -> bookingRepository.findByDriver_Id(principal.getId(), pageable);
            case ADMIN -> bookingRepository.findAll(pageable);
        };
        return PageResponse.from(page.map(BookingResponse::from));
    }

    @Transactional(readOnly = true)
    public TransactionResponse getBookingTransaction(int bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        ensureParticipantOrAdmin(booking, SecurityUtils.getCurrentPrincipal());
        Transaction tx = transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("No transaction found for booking id: " + bookingId));
        return TransactionResponse.from(tx);
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> getAllBookings(Pageable pageable) {
        return PageResponse.from(bookingRepository.findAll(pageable).map(BookingResponse::from));
    }

    private BookingResponse completeBooking(int bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        AuthenticatedPrincipal principal = SecurityUtils.getCurrentPrincipal();
        if (principal.getRole() == Role.USER) {
            throw new UnauthorizedActionException("Only the assigned driver or admin can mark a booking COMPLETED");
        }
        ensureParticipantOrAdmin(booking, principal);
        if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {
            throw new InvalidOperationException("Only CONFIRMED bookings can be completed");
        }
        if (booking.getRide().getRideStatus() != RideStatus.COMPLETED) {
            throw new InvalidOperationException("Cannot mark booking COMPLETED before its ride is COMPLETED");
        }
        booking.setBookingStatus(BookingStatus.COMPLETED);
        Booking saved = bookingRepository.save(booking);

        transactionRepository.findFirstByBooking_IdOrderByCreatedAtDesc(saved.getId()).ifPresent(tx -> {
            tx.setPaymentStatus(PaymentStatus.PAID);
            transactionRepository.save(tx);
        });
        return BookingResponse.from(saved);
    }

    private Booking findBookingOrThrow(int bookingId) {
        return bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));
    }

    private void ensureParticipantOrAdmin(Booking booking, AuthenticatedPrincipal principal) {
        boolean isAdmin = principal.getRole() == Role.ADMIN;
        boolean isOwner = principal.getRole() == Role.USER && booking.getUser().getId() == principal.getId();
        boolean isAssignedDriver = principal.getRole() == Role.DRIVER
            && booking.getDriver() != null
            && booking.getDriver().getId() == principal.getId();
        if (!isAdmin && !isOwner && !isAssignedDriver) {
            throw new UnauthorizedActionException("You are not authorized to access this booking");
        }
    }

    private String generateUniqueBookingCode() {
        String code;
        do {
            code = "BKG-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        } while (bookingRepository.existsByBookingCode(code));
        return code;
    }

    private String trimOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
