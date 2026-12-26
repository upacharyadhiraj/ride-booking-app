package com.ride;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RideBookingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullRideBookingWorkflow_endToEnd() throws Exception {
        // 1. Register user
        String userPayload = """
            {
              "name": "Alice Passenger",
              "email": "passenger.flow@example.com",
              "password": "Password@123",
              "contactNo": 9876543210
            }
            """;
        MvcResult userRegResult = mockMvc.perform(post("/api/auth/register/user")
                .contentType(MediaType.APPLICATION_JSON)
                .content(userPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.data.role").value("USER"))
            .andReturn();
        String userToken = extractToken(userRegResult);

        // 2. Duplicate email is rejected with 409
        mockMvc.perform(post("/api/auth/register/user")
                .contentType(MediaType.APPLICATION_JSON)
                .content(userPayload))
            .andExpect(status().isConflict());

        // 3. Register driver with vehicle
        String driverPayload = """
            {
              "name": "Ravi Driver",
              "email": "driver.flow@example.com",
              "password": "Password@123",
              "contactNo": 9876543211,
              "vehicle": {
                "vehicleNo": "MH12AB1234",
                "vehicleType": "SEDAN",
                "model": "Honda City",
                "color": "Silver"
              }
            }
            """;
        MvcResult driverRegResult = mockMvc.perform(post("/api/auth/register/driver")
                .contentType(MediaType.APPLICATION_JSON)
                .content(driverPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.role").value("DRIVER"))
            .andReturn();
        String driverToken = extractToken(driverRegResult);
        int driverId = objectMapper.readTree(driverRegResult.getResponse().getContentAsString())
            .path("data").path("id").asInt();

        // 4. Unauthenticated request to protected endpoint returns 401
        mockMvc.perform(get("/api/users/me"))
            .andExpect(status().isUnauthorized());

        // 5. Public fare estimate works
        String estimatePayload = """
            {
              "source": "Pune Station",
              "destination": "Hinjewadi Phase 2",
              "vehicleType": "SEDAN"
            }
            """;
        mockMvc.perform(post("/api/fares/estimate")
                .contentType(MediaType.APPLICATION_JSON)
                .content(estimatePayload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.estimatedFare").isNumber());

        // 6. User views available drivers
        mockMvc.perform(get("/api/drivers/available")
                .param("vehicleType", "SEDAN")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.content[0].id").value(driverId));

        // 7. User requests a ride
        String ridePayload = """
            {
              "source": "Pune Station",
              "destination": "Hinjewadi Phase 2",
              "pickupLat": 18.5289,
              "pickupLng": 73.8744,
              "dropoffLat": 18.5913,
              "dropoffLng": 73.7389,
              "vehicleType": "SEDAN",
              "autoAssignDriver": true
            }
            """;
        MvcResult rideResult = mockMvc.perform(post("/api/rides")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(ridePayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.rideCode").isNotEmpty())
            .andExpect(jsonPath("$.data.rideStatus").value("REQUESTED"))
            .andExpect(jsonPath("$.data.driverId").value(driverId))
            .andReturn();
        int rideId = objectMapper.readTree(rideResult.getResponse().getContentAsString())
            .path("data").path("id").asInt();

        // 8. User creates and confirms booking
        String bookingPayload = """
            {
              "rideId": %d,
              "paymentMethod": "UPI",
              "notes": "Call on arrival"
            }
            """.formatted(rideId);
        MvcResult bookingResult = mockMvc.perform(post("/api/bookings")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(bookingPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.bookingStatus").value("PENDING"))
            .andReturn();
        int bookingId = objectMapper.readTree(bookingResult.getResponse().getContentAsString())
            .path("data").path("id").asInt();

        mockMvc.perform(post("/api/bookings/" + bookingId + "/confirm")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.bookingStatus").value("CONFIRMED"));

        // 9. Driver accepts, starts, and completes the ride
        mockMvc.perform(post("/api/rides/" + rideId + "/accept")
                .header("Authorization", "Bearer " + driverToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.rideStatus").value("ACCEPTED"));

        mockMvc.perform(get("/api/drivers/me")
                .header("Authorization", "Bearer " + driverToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.driverStatus").value("BUSY"));

        mockMvc.perform(post("/api/rides/" + rideId + "/start")
                .header("Authorization", "Bearer " + driverToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.rideStatus").value("IN_PROGRESS"));

        mockMvc.perform(post("/api/rides/" + rideId + "/complete")
                .header("Authorization", "Bearer " + driverToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.rideStatus").value("COMPLETED"))
            .andExpect(jsonPath("$.data.finalFare").isNumber());

        // 10. Driver is AVAILABLE again & booking is COMPLETED
        mockMvc.perform(get("/api/drivers/me")
                .header("Authorization", "Bearer " + driverToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.driverStatus").value("AVAILABLE"));

        mockMvc.perform(get("/api/bookings/" + bookingId)
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.bookingStatus").value("COMPLETED"));

        // 11. User cannot access admin endpoints (403)
        mockMvc.perform(get("/api/admin/summary")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isForbidden());

        // 12. Password is never exposed in user profile response
        MvcResult profileResult = mockMvc.perform(get("/api/users/me")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andReturn();
        assertThat(profileResult.getResponse().getContentAsString()).doesNotContain("password");

        // 13. Transaction status is PAID after ride completion
        mockMvc.perform(get("/api/bookings/" + bookingId + "/transaction")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.paymentStatus").value("PAID"))
            .andExpect(jsonPath("$.data.transactionType").value("UPI"));

        // 14. Security & error handling checks
        mockMvc.perform(get("/api/users/me")
                .header("Authorization", "Bearer invalid.jwt.token"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/drivers/me/availability")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"OFFLINE\"}"))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/summary")
                .header("Authorization", "Bearer " + driverToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/non-existent-endpoint"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/non-existent-endpoint")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/health")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isMethodNotAllowed());
    }

    @Test
    void rideRejectAndBookingCancelWorkflow_andGuards() throws Exception {
        // Register user + two drivers (SEDAN + BIKE)
        String userToken = extractToken(mockMvc.perform(post("/api/auth/register/user")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"QA Rider\",\"email\":\"qa.rider@example.com\",\"password\":\"Password@123\",\"contactNo\":9000000001}"))
            .andExpect(status().isCreated()).andReturn());

        MvcResult sedanRes = mockMvc.perform(post("/api/auth/register/driver")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Sedan Driver\",\"email\":\"qa.sedan@example.com\",\"password\":\"Password@123\",\"contactNo\":9000000002,\"vehicle\":{\"vehicleNo\":\"MH14QA1111\",\"vehicleType\":\"SEDAN\",\"model\":\"Ciaz\",\"color\":\"Grey\"}}"))
            .andExpect(status().isCreated()).andReturn();
        String sedanToken = extractToken(sedanRes);
        int sedanId = objectMapper.readTree(sedanRes.getResponse().getContentAsString()).path("data").path("id").asInt();

        MvcResult bikeRes = mockMvc.perform(post("/api/auth/register/driver")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Bike Driver\",\"email\":\"qa.bike@example.com\",\"password\":\"Password@123\",\"contactNo\":9000000003,\"vehicle\":{\"vehicleNo\":\"MH14QA2222\",\"vehicleType\":\"BIKE\",\"model\":\"Pulsar\",\"color\":\"Black\"}}"))
            .andExpect(status().isCreated()).andReturn();
        int bikeId = objectMapper.readTree(bikeRes.getResponse().getContentAsString()).path("data").path("id").asInt();

        // Request ride (no auto-assign)
        MvcResult rideRes = mockMvc.perform(post("/api/rides")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"source\":\"Kothrud\",\"destination\":\"Viman Nagar\",\"vehicleType\":\"SEDAN\",\"autoAssignDriver\":false}"))
            .andExpect(status().isCreated()).andReturn();
        int rideId = objectMapper.readTree(rideRes.getResponse().getContentAsString()).path("data").path("id").asInt();

        // Assigning BIKE driver to SEDAN ride is rejected (400)
        mockMvc.perform(post("/api/rides/" + rideId + "/assign")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"driverId\":" + bikeId + "}"))
            .andExpect(status().isBadRequest());

        // Rejecting unassigned ride is rejected (400)
        mockMvc.perform(post("/api/rides/" + rideId + "/reject")
                .header("Authorization", "Bearer " + sedanToken))
            .andExpect(status().isBadRequest());

        // Assign SEDAN driver -> reject -> reassign -> accept
        mockMvc.perform(post("/api/rides/" + rideId + "/assign")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"driverId\":" + sedanId + "}"))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/rides/" + rideId + "/reject")
                .header("Authorization", "Bearer " + sedanToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Far away\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.rideStatus").value("REJECTED"))
            .andExpect(jsonPath("$.data.driverId").doesNotExist());

        mockMvc.perform(post("/api/rides/" + rideId + "/assign")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"driverId\":" + sedanId + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.rideStatus").value("REQUESTED"));

        mockMvc.perform(post("/api/rides/" + rideId + "/accept")
                .header("Authorization", "Bearer " + sedanToken))
            .andExpect(status().isOk());

        // Driver cannot go OFFLINE while on active ride (400)
        mockMvc.perform(patch("/api/drivers/me/availability")
                .header("Authorization", "Bearer " + sedanToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"OFFLINE\"}"))
            .andExpect(status().isBadRequest());

        // Create booking -> confirm -> cancel booking cancels ride & frees driver & marks tx FAILED
        MvcResult bookingRes = mockMvc.perform(post("/api/bookings")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"rideId\":" + rideId + ",\"paymentMethod\":\"CARD\"}"))
            .andExpect(status().isCreated()).andReturn();
        int bookingId = objectMapper.readTree(bookingRes.getResponse().getContentAsString()).path("data").path("id").asInt();

        mockMvc.perform(post("/api/bookings/" + bookingId + "/confirm")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.bookingStatus").value("CANCELLED"));

        mockMvc.perform(get("/api/rides/" + rideId)
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.rideStatus").value("CANCELLED"));

        mockMvc.perform(get("/api/drivers/me")
                .header("Authorization", "Bearer " + sedanToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.driverStatus").value("AVAILABLE"));

        mockMvc.perform(get("/api/bookings/" + bookingId + "/transaction")
                .header("Authorization", "Bearer " + userToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.paymentStatus").value("FAILED"));
    }

    private String extractToken(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("token").asText();
    }
}
