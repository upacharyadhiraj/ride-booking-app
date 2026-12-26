package com.ride.security;

import com.ride.entity.Driver;
import com.ride.entity.User;
import com.ride.repository.DriverRepository;
import com.ride.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AppUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;

    public AppUserDetailsService(UserRepository userRepository, DriverRepository driverRepository) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            return new AuthenticatedPrincipal(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPassword(),
                user.getRole()
            );
        }

        Optional<Driver> driverOpt = driverRepository.findByEmailIgnoreCase(email);
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            return new AuthenticatedPrincipal(
                driver.getId(),
                driver.getName(),
                driver.getEmail(),
                driver.getPassword(),
                driver.getRole()
            );
        }

        throw new UsernameNotFoundException("Account not found for email: " + email);
    }
}
