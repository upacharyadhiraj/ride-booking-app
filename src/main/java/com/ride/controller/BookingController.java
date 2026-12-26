package com.ride.controller;

import com.ride.dto.booking.BookingCreateRequest;
import com.ride.dto.booking.BookingResponse;
import com.ride.dto.booking.BookingStatusUpdateRequest;
import com.ride.dto.booking.TransactionResponse;
import com.ride.dto.common.ApiResponse;
import com.ride.dto.common.PageResponse;
import com.ride.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<BookingResponse>> createBooking(@Valid @RequestBody BookingCreateRequest request) {
        BookingResponse response = bookingService.createBooking(request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Booking created successfully", response));
    }

    @GetMapping("/history")
    public ApiResponse<PageResponse<BookingResponse>> getMyBookings(
        @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ApiResponse.ok(bookingService.getMyBookings(pageable));
    }

    @GetMapping("/code/{bookingCode}")
    public ApiResponse<BookingResponse> getBookingByCode(@PathVariable String bookingCode) {
        return ApiResponse.ok(bookingService.getBookingByCode(bookingCode));
    }

    @GetMapping("/{id}")
    public ApiResponse<BookingResponse> getBookingById(@PathVariable int id) {
        return ApiResponse.ok(bookingService.getBookingById(id));
    }

    @GetMapping("/{id}/transaction")
    public ApiResponse<TransactionResponse> getBookingTransaction(@PathVariable int id) {
        return ApiResponse.ok(bookingService.getBookingTransaction(id));
    }

    @PostMapping("/{id}/confirm")
    public ApiResponse<BookingResponse> confirmBooking(@PathVariable int id) {
        return ApiResponse.ok("Booking confirmed", bookingService.confirmBooking(id));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<BookingResponse> updateStatus(
        @PathVariable int id,
        @Valid @RequestBody BookingStatusUpdateRequest request
    ) {
        return ApiResponse.ok(
            "Booking status updated to " + request.status(),
            bookingService.updateBookingStatus(id, request.status())
        );
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<BookingResponse> cancelBooking(@PathVariable int id) {
        return ApiResponse.ok("Booking cancelled", bookingService.cancelBooking(id));
    }
}
