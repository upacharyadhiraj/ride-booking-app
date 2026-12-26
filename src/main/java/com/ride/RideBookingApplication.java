package com.ride;

import com.ride.config.FareProperties;
import com.ride.config.JwtProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({JwtProperties.class, FareProperties.class})
public class RideBookingApplication {

    public static void main(String[] args) {
        SpringApplication.run(RideBookingApplication.class, args);
    }
}
