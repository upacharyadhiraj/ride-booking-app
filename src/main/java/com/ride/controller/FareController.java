package com.ride.controller;

import com.ride.dto.common.ApiResponse;
import com.ride.dto.fare.FareEstimateRequest;
import com.ride.dto.fare.FareEstimateResponse;
import com.ride.service.FareService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/fares")
public class FareController {

    private final FareService fareService;

    public FareController(FareService fareService) {
        this.fareService = fareService;
    }

    @PostMapping("/estimate")
    public ApiResponse<FareEstimateResponse> estimateFare(@Valid @RequestBody FareEstimateRequest request) {
        return ApiResponse.ok("Fare estimated successfully", fareService.estimateFare(request));
    }

    @GetMapping("/rates")
    public ApiResponse<Map<String, Object>> getRates() {
        return ApiResponse.ok(fareService.getRateCard());
    }
}
