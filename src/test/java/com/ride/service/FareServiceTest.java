package com.ride.service;

import com.ride.config.FareProperties;
import com.ride.dto.fare.FareEstimateRequest;
import com.ride.dto.fare.FareEstimateResponse;
import com.ride.enums.VehicleType;
import com.ride.exception.InvalidOperationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.EnumMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FareServiceTest {

    private FareService fareService;

    @BeforeEach
    void setUp() {
        FareProperties properties = new FareProperties();
        properties.setBaseFare(50.0);
        properties.setMinimumFare(40.0);
        properties.setDefaultPerKmRate(12.0);
        Map<VehicleType, Double> rates = new EnumMap<>(VehicleType.class);
        rates.put(VehicleType.BIKE, 7.0);
        rates.put(VehicleType.AUTO, 10.0);
        rates.put(VehicleType.MINI, 12.0);
        rates.put(VehicleType.SEDAN, 15.0);
        rates.put(VehicleType.XUV, 18.0);
        properties.setVehicleRates(rates);
        fareService = new FareService(properties);
    }

    @Test
    void estimateFare_withCoordinates_usesHaversineFormula() {
        FareEstimateRequest request = new FareEstimateRequest(
            "Point A", "Point B", 18.5204, 73.8567, 18.5679, 73.9143, VehicleType.SEDAN
        );

        FareEstimateResponse response = fareService.estimateFare(request);

        assertThat(response.distanceMethod()).isEqualTo("HAVERSINE_COORDINATES");
        assertThat(response.distanceKm()).isGreaterThan(5.0).isLessThan(15.0);
        assertThat(response.baseFare()).isEqualTo(50.0);
        assertThat(response.perKmRate()).isEqualTo(15.0);
        assertThat(response.estimatedFare()).isEqualTo(
            Math.round((50.0 + response.distanceKm() * 15.0) * 100.0) / 100.0
        );
    }

    @Test
    void estimateFare_withoutCoordinates_isDeterministicAndSymmetric() {
        FareEstimateRequest forward = new FareEstimateRequest(
            "Pune Station", "Hinjewadi", null, null, null, null, VehicleType.MINI
        );
        FareEstimateRequest reverse = new FareEstimateRequest(
            "Hinjewadi", "Pune Station", null, null, null, null, VehicleType.MINI
        );

        FareEstimateResponse r1 = fareService.estimateFare(forward);
        FareEstimateResponse r2 = fareService.estimateFare(reverse);

        assertThat(r1.distanceMethod()).isEqualTo("DETERMINISTIC_LOCATION_ESTIMATE");
        assertThat(r1.distanceKm()).isEqualTo(r2.distanceKm());
        assertThat(r1.estimatedFare()).isEqualTo(r2.estimatedFare());
    }

    @Test
    void estimateFare_withPartialCoordinates_throwsInvalidOperation() {
        FareEstimateRequest request = new FareEstimateRequest(
            "Point A", "Point B", 18.5204, 73.8567, null, null, VehicleType.SEDAN
        );

        assertThatThrownBy(() -> fareService.estimateFare(request))
            .isInstanceOf(InvalidOperationException.class)
            .hasMessageContaining("all four coordinates");
    }

    @Test
    void computeFareAmount_scalesWithVehicleType() {
        double bike = fareService.computeFareAmount(10.0, VehicleType.BIKE);
        double sedan = fareService.computeFareAmount(10.0, VehicleType.SEDAN);
        double xuv = fareService.computeFareAmount(10.0, VehicleType.XUV);

        assertThat(bike).isEqualTo(120.0);
        assertThat(sedan).isEqualTo(200.0);
        assertThat(xuv).isEqualTo(230.0);
    }
}
