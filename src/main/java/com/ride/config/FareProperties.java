package com.ride.config;

import com.ride.enums.VehicleType;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.EnumMap;
import java.util.Map;

@ConfigurationProperties(prefix = "app.fare")
public class FareProperties {
    private double baseFare = 50.0;
    private double minimumFare = 40.0;
    private double defaultPerKmRate = 12.0;
    private Map<VehicleType, Double> vehicleRates = new EnumMap<>(VehicleType.class);

    public double getBaseFare() {
        return baseFare;
    }

    public void setBaseFare(double baseFare) {
        this.baseFare = baseFare;
    }

    public double getMinimumFare() {
        return minimumFare;
    }

    public void setMinimumFare(double minimumFare) {
        this.minimumFare = minimumFare;
    }

    public double getDefaultPerKmRate() {
        return defaultPerKmRate;
    }

    public void setDefaultPerKmRate(double defaultPerKmRate) {
        this.defaultPerKmRate = defaultPerKmRate;
    }

    public Map<VehicleType, Double> getVehicleRates() {
        return vehicleRates;
    }

    public void setVehicleRates(Map<VehicleType, Double> vehicleRates) {
        this.vehicleRates = vehicleRates;
    }

    public double getRateFor(VehicleType vehicleType) {
        if (vehicleType == null) {
            return defaultPerKmRate;
        }
        return vehicleRates.getOrDefault(vehicleType, defaultPerKmRate);
    }
}
