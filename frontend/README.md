# RideFlow Frontend (React + Vite)

Responsive web frontend for the Ride Booking Spring Boot backend.

## Features
- **Public Landing Page**: Hero ("Your Ride, Your Way."), live fare estimator, How It Works, Features, Why Choose Us, responsive navbar & footer.
- **Auth**: Rider registration, Driver registration (with vehicle details), unified Login (`USER`, `DRIVER`, `ADMIN`), password visibility toggle, client & server validation.
- **Rider Portal (`USER`)**: Dashboard stats, active ride tracker, 7-step ride booking flow, available drivers view, ride history, booking history & transaction status modal, profile editor.
- **Driver Portal (`DRIVER`)**: Online/Offline availability toggle, incoming ride requests (Accept/Reject with reason), active ride controls (Start/Complete), completed earnings computed from real ride data, ride history, profile & vehicle editor.
- **Admin Console (`ADMIN`)**: Overview KPIs + Recharts bar/pie charts from real backend metrics, paginated user/driver/ride/booking tables, ride status filter, booking transaction status lookup.

## Setup & Run

```bash
cd frontend
cp .env.example .env      # Set VITE_API_BASE_URL (use http://localhost:8081 if port 8080 is busy)
npm install
npm run dev               # Runs at http://localhost:5173
```

## Build for Production

```bash
npm run build
npm run preview
```

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | Base URL of the Spring Boot backend API |
