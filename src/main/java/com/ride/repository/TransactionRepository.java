package com.ride.repository;

import com.ride.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Integer> {
    Page<Transaction> findByUser_Id(int userId, Pageable pageable);
    Optional<Transaction> findFirstByBooking_IdOrderByCreatedAtDesc(int bookingId);
}
