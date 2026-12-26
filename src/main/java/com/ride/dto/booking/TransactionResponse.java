package com.ride.dto.booking;

import com.ride.entity.Transaction;
import com.ride.enums.PaymentStatus;
import com.ride.enums.TransactionType;

import java.time.Instant;

public record TransactionResponse(
    int id,
    TransactionType transactionType,
    PaymentStatus paymentStatus,
    double amount,
    int userId,
    Integer bookingId,
    Instant createdAt
) {
    public static TransactionResponse from(Transaction tx) {
        return new TransactionResponse(
            tx.getId(),
            tx.getTransactionType(),
            tx.getPaymentStatus(),
            tx.getAmount(),
            tx.getUser().getId(),
            tx.getBooking() != null ? tx.getBooking().getId() : null,
            tx.getCreatedAt()
        );
    }
}
