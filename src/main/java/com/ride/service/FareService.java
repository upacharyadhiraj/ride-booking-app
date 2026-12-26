package com.ride.service;

import com.ride.config.FareProperties;
import com.ride.dto.fare.FareEstimateRequest;
import com.ride.dto.fare.FareEstimateResponse;
import com.ride.enums.VehicleType;
import com.ride.exception.InvalidOperationException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumMap;
import java.util.Map;

/**
 * Calculates trip distance and estimated/final fares without external paid APIs.
 *
 * <p>Distance calculation strategy:
 * <ol>
 *   <li>If pickup and dropoff latitude/longitude are all supplied, uses the Haversine
 *       great-circle formula multiplied by a 1.25 road-factor approximation.</li>
 *   <li>Otherwise, derives a deterministic pseudo-distance (2.0 km to 25.0 km) from the
 *       normalized source/destination names so repeated estimates for the same route stay consistent.</li>
 * </ol>
 */
@Service
public class FareService {

    private static final double EARTH_RADIUS_KM = 6371.0;
    private static final double ROAD_FACTOR = 1.25;

    private final FareProperties fareProperties;

    public FareService(FareProperties fareProperties) {
        this.fareProperties = fareProperties;
    }

    public FareEstimateResponse estimateFare(FareEstimateRequest request) {
        DistanceResult distance = calculateDistance(
            request.source(),
            request.destination(),
            request.pickupLat(),
            request.pickupLng(),
            request.dropoffLat(),
            request.dropoffLng()
        );
        double perKmRate = fareProperties.getRateFor(request.vehicleType());
        double fare = computeFareAmount(distance.distanceKm(), request.vehicleType());

        return new FareEstimateResponse(
            request.source().trim(),
            request.destination().trim(),
            request.vehicleType(),
            distance.distanceKm(),
            distance.method(),
            round2(fareProperties.getBaseFare()),
            round2(perKmRate),
            fare
        );
    }

    public DistanceResult calculateDistance(
        String source,
        String destination,
        Double pickupLat,
        Double pickupLng,
        Double dropoffLat,
        Double dropoffLng
    ) {
        int coordCount = (pickupLat != null ? 1 : 0)
            + (pickupLng != null ? 1 : 0)
            + (dropoffLat != null ? 1 : 0)
            + (dropoffLng != null ? 1 : 0);
        if (coordCount > 0 && coordCount < 4) {
            throw new InvalidOperationException(
                "Provide all four coordinates (pickupLat, pickupLng, dropoffLat, dropoffLng) or omit all of them"
            );
        }
        if (coordCount == 4) {
            double haversineKm = haversineDistanceKm(pickupLat, pickupLng, dropoffLat, dropoffLng);
            double roadKm = Math.max(0.5, haversineKm * ROAD_FACTOR);
            return new DistanceResult(round2(roadKm), "HAVERSINE_COORDINATES");
        }

        double estimatedKm = deterministicNameDistanceKm(source, destination);
        return new DistanceResult(round2(estimatedKm), "DETERMINISTIC_LOCATION_ESTIMATE");
    }

    public double computeFareAmount(double distanceKm, VehicleType vehicleType) {
        double safeDistance = Math.max(0.5, distanceKm);
        double perKmRate = fareProperties.getRateFor(vehicleType);
        double rawFare = fareProperties.getBaseFare() + (safeDistance * perKmRate);
        return round2(Math.max(fareProperties.getMinimumFare(), rawFare));
    }

    public Map<String, Object> getRateCard() {
        Map<VehicleType, Double> rates = new EnumMap<>(VehicleType.class);
        for (VehicleType type : VehicleType.values()) {
            rates.put(type, round2(fareProperties.getRateFor(type)));
        }
        return Map.of(
            "baseFare", round2(fareProperties.getBaseFare()),
            "minimumFare", round2(fareProperties.getMinimumFare()),
            "perKmRates", rates
        );
    }

    private double haversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
            + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
            * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    private double deterministicNameDistanceKm(String source, String destination) {
        String a = source == null ? "" : source.trim().toLowerCase();
        String b = destination == null ? "" : destination.trim().toLowerCase();
        if (a.equals(b)) {
            return 1.0;
        }
        // Order-independent key so A->B and B->A estimate the same distance.
        String key = a.compareTo(b) <= 0 ? a + "|" + b : b + "|" + a;
        int hash = Math.abs(key.hashCode());
        return 2.0 + (hash % 230) / 10.0; // Range: 2.0 km to 24.9 km
    }

    private double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    public record DistanceResult(double distanceKm, String method) {}
}
