# Ride Booking Application (Full Stack)

A full-stack Ride Booking platform built with **React + Vite** on the frontend and **Java, Spring Boot 3.5, Spring Data JPA, Hibernate, Spring Security (JWT), and PostgreSQL** on the backend.

## Technology Stack

### Backend
- **Java 17+** (verified on JDK 24)
- **Spring Boot 3.5.16** (Spring MVC, Spring Data JPA, Spring Validation, Spring Security)
- **Hibernate 6** / Jakarta Persistence 3
- **JWT (`jjwt` 0.13.0)** stateless authentication + **BCrypt** password hashing
- **PostgreSQL** (runtime) / **H2** (test scope only)
- **Maven** (with included Maven Wrapper `mvnw` / `mvnw.cmd`)
- **JUnit 5, Mockito, MockMvc**

### Frontend
- **React 18** + **Vite 5** (JavaScript, HTML5, CSS3)
- **React Router DOM 6** (role-based protected routing)
- **Axios** (centralized client with JWT & error interceptors)
- **Lucide React** (icons)
- **Recharts** (admin analytics charts backed by live API data)

## Architecture Overview

```text
HTTP Client / Postman
        │  (JSON + Bearer JWT)
        ▼
  JwtAuthenticationFilter  ──►  SecurityConfig (Role-based access)
        │
        ▼
    Controller Layer       ──►  Jakarta Validation + GlobalExceptionHandler
        │  (DTOs only)
        ▼
     Service Layer         ──►  Business rules, state transitions, FareService
        │
        ▼
   Repository Layer        ──►  Spring Data JPA / Hibernate
        │
        ▼
      PostgreSQL
```

## Project Structure

```text
src/main/java/com/ride/
├── RideBookingApplication.java     # Spring Boot entrypoint
├── config/                         # SecurityConfig, JwtProperties, FareProperties, AdminBootstrapConfig
├── controller/                     # REST controllers (Auth, User, Driver, Ride, Booking, Fare, Admin, Health)
├── dto/                            # Request/response Java records with Jakarta Validation
├── entity/                         # User, Driver, Vehicle, Ride, Booking, Transaction
├── enums/                          # Role, DriverStatus, RideStatus, BookingStatus, VehicleType, TransactionType, PaymentStatus
├── exception/                      # Custom exceptions + GlobalExceptionHandler (@RestControllerAdvice)
├── repository/                     # Spring Data JPA repositories
├── security/                       # JwtService, JwtAuthenticationFilter, AppUserDetailsService, SecurityUtils
└── service/                        # Business logic (Auth, User, Driver, Ride, Booking, Fare, Admin)
```

## Database Setup

1. Ensure PostgreSQL is running locally on port `5432`.
2. Ensure the database `RideBookingApp` exists (PostgreSQL database names are case-sensitive when quoted):
   ```sql
   CREATE DATABASE "RideBookingApp";
   ```
3. Tables (`users`, `drivers`, `vehicles`, `rides`, `bookings`, `transactions`) are created and updated automatically via `spring.jpa.hibernate.ddl-auto=update`.

## Environment Configuration

Copy the values from `.env.example` into your shell/IDE environment variables (no secrets are hardcoded in the repository):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DB_URL` | No | `jdbc:postgresql://localhost:5432/RideBookingApp` | PostgreSQL JDBC URL |
| `DB_USERNAME` | No | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | **Yes** | *(empty)* | PostgreSQL password |
| `JWT_SECRET` | **Yes** | *(none)* | Secret key (≥ 32 characters) for HS256 JWT signing |
| `JWT_EXPIRATION_MS` | No | `86400000` | Token validity in ms (default: 24 hours) |
| `SERVER_PORT` | No | `8080` | HTTP server port |
| `FARE_BASE` | No | `50.00` | Base fare for all rides |
| `FARE_MINIMUM` | No | `40.00` | Minimum fare floor |
| `FARE_RATE_BIKE/AUTO/MINI/SEDAN/XUV` | No | `7/10/12/15/18` | Per-kilometre rates |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | No | *(empty)* | Optionally bootstraps an initial `ADMIN` user on startup |

## Quick Start (After Cloning)

```bash
git clone https://github.com/<your-username>/ride-booking-backend.git
cd ride-booking-backend
```

### Windows PowerShell
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"   # or your JDK 17+ path
$env:DB_PASSWORD = "your_postgres_password"
$env:JWT_SECRET = "replace-with-a-strong-random-secret-key-min-32-chars"
.\mvnw.cmd spring-boot:run
```

### macOS / Linux (Bash)
```bash
export DB_PASSWORD="your_postgres_password"
export JWT_SECRET="$(openssl rand -base64 32)"
chmod +x mvnw
./mvnw spring-boot:run
```

### Running Tests & Packaging
```powershell
# Windows PowerShell
.\mvnw.cmd test
.\mvnw.cmd package
```
```bash
# macOS / Linux
./mvnw test
./mvnw package
```

Tests run against an in-memory H2 database (`src/test/resources/application-test.properties`) and do not modify your PostgreSQL database.

> **Note for Windows + OneDrive users:** If `.\mvnw.cmd clean` reports a file lock on `target\classes`, pause OneDrive sync or close your IDE briefly, or run `.\mvnw.cmd test` / `.\mvnw.cmd package` directly.

## Fare Calculation Strategy

No paid third-party mapping API is used. `FareService` computes distance in two ways:
1. **Coordinates provided** (`pickupLat`, `pickupLng`, `dropoffLat`, `dropoffLng`): Haversine great-circle formula × `1.25` road-factor approximation.
2. **Location names only**: deterministic symmetric hash-based estimate between `2.0 km` and `24.9 km`, so repeated estimates for the same route stay consistent.

Formula: `fare = max(minimumFare, baseFare + distanceKm × perKmRate(vehicleType))`.

## REST API Endpoints

### Health & Authentication (Public)
- `GET  /api/health` — Service health check
- `POST /api/auth/register/user` — Register passenger (`USER`)
- `POST /api/auth/register/driver` — Register driver (`DRIVER`) with vehicle details
- `POST /api/auth/login` — Login as `USER`, `DRIVER`, or `ADMIN` and receive JWT

### Users (`USER` / `ADMIN`)
- `GET  /api/users/me` — Current user profile
- `PUT  /api/users/me` — Update current user profile
- `GET  /api/users/me/rides` — Current user's paginated ride history
- `GET  /api/users/{id}` — View user details (self or admin)
- `PUT  /api/users/{id}` — Update user details (self or admin)
- `GET  /api/users/{id}/rides` — User ride history (self or admin)

### Drivers
- `GET   /api/drivers/available?vehicleType=SEDAN` — View available drivers (authenticated)
- `GET   /api/drivers/{id}` — View driver details (authenticated)
- `GET   /api/drivers/me` — Current driver profile (`DRIVER` / `ADMIN`)
- `PUT   /api/drivers/me` — Update current driver & vehicle details (`DRIVER` / `ADMIN`)
- `PATCH /api/drivers/me/availability` — Update status: `AVAILABLE`, `BUSY`, `OFFLINE`
- `GET   /api/drivers/me/rides` — Driver's paginated ride history
- `PUT   /api/drivers/{id}` — Update driver profile (self or admin)
- `PATCH /api/drivers/{id}/availability` — Update driver status (self or admin)

### Fares (Public)
- `GET  /api/fares/rates` — View configurable base fare, minimum fare, and per-km rates
- `POST /api/fares/estimate` — Calculate estimated distance and fare

### Rides (Authenticated, role- & ownership-enforced)
- `POST /api/rides` — Request a new ride (`USER` / `ADMIN`), generates unique `RIDE-XXXXXXXX` code
- `POST /api/rides/{id}/assign` — Assign specific or first available driver (`USER` / `ADMIN`)
- `POST /api/rides/{id}/accept` — Accept ride (`DRIVER` / `ADMIN`; sets driver `BUSY`)
- `POST /api/rides/{id}/reject` — Reject ride with optional reason (`DRIVER` / `ADMIN`)
- `POST /api/rides/{id}/start` — Start accepted ride (`DRIVER` / `ADMIN`)
- `POST /api/rides/{id}/complete` — Complete ride, store `finalFare`, free driver (`AVAILABLE`), complete booking & mark transaction `PAID`
- `POST /api/rides/{id}/cancel` — Cancel ride with optional reason (owner, assigned driver, or admin)
- `GET  /api/rides/{id}` — View ride by ID
- `GET  /api/rides/code/{rideCode}` — View ride by unique ride code
- `GET  /api/rides/history` — Paginated ride history for current account

### Bookings (Authenticated, role- & ownership-enforced)
- `POST  /api/bookings` — Create booking for a ride (`USER` / `ADMIN`)
- `POST  /api/bookings/{id}/confirm` — Confirm booking and create `Transaction`
- `GET   /api/bookings/{id}` — View booking by ID
- `GET   /api/bookings/code/{bookingCode}` — View booking by unique booking code
- `GET   /api/bookings/{id}/transaction` — View payment transaction status for a booking
- `PATCH /api/bookings/{id}/status` — Update booking status (`CONFIRMED`, `CANCELLED`, `COMPLETED`)
- `POST  /api/bookings/{id}/cancel` — Cancel booking and linked active ride
- `GET   /api/bookings/history` — Paginated booking history

### Admin (`ADMIN` only)
- `GET /api/admin/summary` — Counts of users, drivers, rides by status, and bookings
- `GET /api/admin/users` — Paginated list of users
- `GET /api/admin/drivers` — Paginated list of drivers
- `GET /api/admin/rides?status=REQUESTED` — Paginated list of rides
- `GET /api/admin/bookings` — Paginated list of bookings

## Example Request / Response

### `POST /api/auth/register/user`
```json
{
  "name": "Alice Passenger",
  "email": "alice@example.com",
  "password": "Password@123",
  "contactNo": 9876543210
}
```
Response (`201 Created`):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "<jwt>",
    "tokenType": "Bearer",
    "expiresInMs": 86400000,
    "id": 1,
    "name": "Alice Passenger",
    "email": "alice@example.com",
    "role": "USER"
  },
  "errors": null,
  "timestamp": "2026-12-26T10:45:00Z"
}
```

### `POST /api/rides`
```json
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
```

## User Roles

| Role | Portal Route | Key Capabilities |
| --- | --- | --- |
| `USER` | `/user/dashboard` | Estimate fares, request rides, create/confirm/cancel bookings, view history & transactions, update profile |
| `DRIVER` | `/driver/dashboard` | Toggle availability, accept/reject assigned rides, start/complete trips, view earnings & history, update vehicle |
| `ADMIN` | `/admin/dashboard` | Live metrics & charts, manage/view users, drivers, rides, bookings & transactions |

## Frontend Setup & Running

1. Configure the backend URL in `frontend/.env` (copy from `frontend/.env.example`):
   ```env
   VITE_API_BASE_URL=http://localhost:8080
   # Use http://localhost:8081 if port 8080 is occupied on your machine
   ```
   *(The backend CORS config already allows `http://localhost:5173` and `http://localhost:3000`.)*
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open **`http://localhost:5173`**.
3. Production build:
   ```bash
   npm run build
   npm run preview
   ```

## Postman Testing

Import `postman/RideBookingApp.postman_collection.json` into Postman (49 requests across 8 folders). Run requests in folder order (`0` → `6`): test scripts assert status codes and automatically save `userToken`, `driverToken`, `driverId`, `rideId`, `rideCode`, `cancelRideId`, `bookingId`, `bookingCode`, and `cancelBookingId`.

To test folder `7. Admin`, start the server with `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables set, then execute **Login Admin** to populate `adminToken`.

## Screenshots

Add screenshots of the deployed or local UI under `docs/screenshots/`:
- Landing Page (`/` — Hero & Instant Fare Estimator)
- Rider Dashboard & 7-Step Ride Booking Flow (`/user/dashboard`, `/user/book`)
- Driver Dashboard (`/driver/dashboard`)
- Admin Analytics Dashboard (`/admin/dashboard`)
