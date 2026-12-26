package com.ride.config;

import com.ride.entity.User;
import com.ride.enums.Role;
import com.ride.repository.DriverRepository;
import com.ride.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Optionally creates an initial ADMIN account when ADMIN_EMAIL and ADMIN_PASSWORD
 * environment variables are provided. Never seeds hardcoded credentials.
 */
@Configuration
public class AdminBootstrapConfig {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapConfig.class);

    @Bean
    public CommandLineRunner seedAdmin(
        UserRepository userRepository,
        DriverRepository driverRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.bootstrap.admin.name:System Admin}") String name,
        @Value("${app.bootstrap.admin.email:}") String email,
        @Value("${app.bootstrap.admin.password:}") String password,
        @Value("${app.bootstrap.admin.contact-no:9999999999}") long contactNo
    ) {
        return args -> {
            if (email == null || email.isBlank() || password == null || password.isBlank()) {
                return;
            }
            String normalizedEmail = email.trim().toLowerCase();
            if (userRepository.existsByEmailIgnoreCase(normalizedEmail)
                || driverRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                return;
            }
            User admin = new User();
            admin.setName(name.trim());
            admin.setEmail(normalizedEmail);
            admin.setPassword(passwordEncoder.encode(password));
            admin.setContactNo(contactNo);
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);
            log.info("Bootstrapped initial ADMIN account for {}", normalizedEmail);
        };
    }
}
