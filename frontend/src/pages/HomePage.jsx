import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  ShieldCheck,
  Smartphone,
  Star,
  Zap,
} from 'lucide-react';
import { fareApi } from '../api/services';
import { extractApiError, formatCurrency, POPULAR_LOCATIONS, VEHICLE_TYPES } from '../utils/formatters';
import { getHomePathForRole, useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { isAuthenticated, role } = useAuth();
  const [source, setSource] = useState('Pune Station');
  const [destination, setDestination] = useState('Pune Airport');
  const [vehicleType, setVehicleType] = useState('SEDAN');
  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [estError, setEstError] = useState('');

  const handleQuickEstimate = async (e) => {
    e.preventDefault();
    if (!source.trim() || !destination.trim()) {
      setEstError('Please enter both pickup and destination.');
      return;
    }
    setEstError('');
    setEstimating(true);
    try {
      const p = POPULAR_LOCATIONS.find((l) => l.name.toLowerCase() === source.trim().toLowerCase());
      const d = POPULAR_LOCATIONS.find((l) => l.name.toLowerCase() === destination.trim().toLowerCase());
      const payload = {
        source: source.trim(),
        destination: destination.trim(),
        vehicleType,
        ...(p && d ? { pickupLat: p.lat, pickupLng: p.lng, dropoffLat: d.lat, dropoffLng: d.lng } : {}),
      };
      const res = await fareApi.estimate(payload);
      setEstimate(res.data);
    } catch (err) {
      setEstError(extractApiError(err, 'Could not estimate fare.'));
      setEstimate(null);
    } finally {
      setEstimating(false);
    }
  };

  const bookLink = isAuthenticated ? (role === 'USER' ? '/user/book' : getHomePathForRole(role)) : '/register';

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-pill">
              <Zap size={14} /> Powered by Spring Boot &amp; Real-Time Fare API
            </div>
            <h1 className="hero-title">
              Your Ride, <span>Your Way.</span>
            </h1>
            <p className="hero-subtitle">
              Book reliable city rides in seconds with transparent upfront fare estimation, verified drivers, secure JWT-backed accounts, and complete trip tracking from pickup to drop-off.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={bookLink} className="btn btn-primary btn-lg">
                Book a Ride <ArrowRight size={18} />
              </Link>
              <Link to={isAuthenticated ? getHomePathForRole(role) : '/register'} className="btn btn-outline-light btn-lg">
                {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 mt-6" style={{ color: '#cbd5e1', fontSize: '0.88rem' }}>
              <span className="flex items-center gap-2"><ShieldCheck size={16} color="#22d3ee" /> BCrypt &amp; JWT Security</span>
              <span className="flex items-center gap-2"><Clock size={16} color="#c084fc" /> Upfront Fare Formula</span>
              <span className="flex items-center gap-2"><Car size={16} color="#60a5fa" /> 5 Vehicle Categories</span>
            </div>
          </div>

          {/* Live Fare Estimator Preview */}
          <div className="hero-preview">
            <div className="flex items-center gap-2 mb-4">
              <Calculator size={18} color="#22d3ee" />
              <h3 style={{ color: '#fff', fontSize: '1.05rem' }}>Instant Fare Estimator</h3>
            </div>
            <form className="flex flex-col gap-3" onSubmit={handleQuickEstimate}>
              <div className="form-group">
                <label className="form-label" htmlFor="hero-source" style={{ color: '#e2e8f0' }}>Pickup</label>
                <input
                  id="hero-source"
                  className="form-input"
                  list="hero-locations"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Enter pickup location"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="hero-dest" style={{ color: '#e2e8f0' }}>Destination</label>
                <input
                  id="hero-dest"
                  className="form-input"
                  list="hero-locations"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Enter destination"
                />
              </div>
              <datalist id="hero-locations">
                {POPULAR_LOCATIONS.map((loc) => (
                  <option key={loc.name} value={loc.name} />
                ))}
              </datalist>
              <div className="form-group">
                <label className="form-label" htmlFor="hero-vehicle" style={{ color: '#e2e8f0' }}>Vehicle Type</label>
                <select
                  id="hero-vehicle"
                  className="form-select"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                >
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt} value={vt}>{vt}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary w-full mt-1" disabled={estimating}>
                {estimating ? <><span className="spinner" /> Calculating...</> : 'Calculate Estimated Fare'}
              </button>
            </form>

            {estError && <div className="alert alert-error mt-3">{estError}</div>}
            {estimate && (
              <div
                className="mt-4"
                style={{
                  background: 'rgba(15, 23, 42, 0.55)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: 12,
                  padding: '1rem',
                }}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-xs" style={{ color: '#94a3b8' }}>Estimated Fare ({estimate.vehicleType})</div>
                    <div className="font-bold" style={{ fontSize: '1.5rem', color: '#fff' }}>
                      {formatCurrency(estimate.estimatedFare)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="text-xs" style={{ color: '#94a3b8' }}>Distance</div>
                    <div className="font-bold" style={{ color: '#67e8f9' }}>{estimate.distanceKm} km</div>
                    <div className="text-xs" style={{ color: '#94a3b8' }}>Base {formatCurrency(estimate.baseFare)} + {formatCurrency(estimate.perKmRate)}/km</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="section">
        <div className="container">
          <div className="section-header">
            <div className="section-eyebrow">Simple Process</div>
            <h2 className="section-title">How It Works</h2>
            <p className="text-muted">From pickup selection to trip completion in three effortless steps.</p>
          </div>
          <div className="grid-3">
            {[
              { step: '1', title: 'Set Pickup & Drop-off', desc: 'Choose your pickup location, destination, and preferred vehicle category—Bike, Auto, Mini, Sedan, or XUV.' },
              { step: '2', title: 'Review Fare & Request', desc: 'Get an instant fare breakdown calculated by our backend service before confirming your ride and booking.' },
              { step: '3', title: 'Ride & Track Status', desc: 'A matched available driver accepts, starts, and completes your trip with synchronized booking and payment records.' },
            ].map((item) => (
              <div key={item.step} className="card card-hover">
                <div className="step-number">{item.step}</div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>{item.title}</h3>
                <p className="text-sm text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div className="section-eyebrow">Platform Features</div>
            <h2 className="section-title">Built for Riders, Drivers &amp; Admins</h2>
            <p className="text-muted">Dedicated role-based portals powered by a unified Spring Boot REST API.</p>
          </div>
          <div className="grid-3">
            {[
              { icon: MapPin, color: '#2563eb', bg: '#eff6ff', title: 'Smart Fare Engine', desc: 'Haversine coordinate calculation with deterministic route fallback and configurable per-vehicle rates.' },
              { icon: Car, color: '#7c3aed', bg: '#f5f3ff', title: 'Driver Availability Control', desc: 'Drivers toggle Online/Offline, accept or reject assigned requests, and manage vehicle details effortlessly.' },
              { icon: CreditCard, color: '#06b6d4', bg: '#ecfeff', title: 'Booking & Payment Tracking', desc: 'Create bookings using UPI, Card, or Cash with automatic transaction status updates on completion or cancellation.' },
              { icon: ShieldCheck, color: '#059669', bg: '#ecfdf5', title: 'Role-Based Security', desc: 'Strict JWT authentication and BCrypt hashing keep USER, DRIVER, and ADMIN operations isolated.' },
              { icon: Smartphone, color: '#d97706', bg: '#fffbeb', title: 'Responsive Experience', desc: 'Designed cleanly for desktop, tablet, and mobile screens with intuitive sidebars and drawers.' },
              { icon: Star, color: '#dc2626', bg: '#fef2f2', title: 'Admin Insights', desc: 'Monitor users, drivers, rides, bookings, and transactions with real-time charts from backend metrics.' },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card card-hover">
                  <div className="stat-icon mb-4" style={{ background: feat.bg, color: feat.color }}>
                    <Icon size={24} />
                  </div>
                  <h3 style={{ fontSize: '1.08rem', marginBottom: '0.45rem' }}>{feat.title}</h3>
                  <p className="text-sm text-muted">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section id="why-us" className="section">
        <div className="container">
          <div
            className="card"
            style={{
              background: 'linear-gradient(135deg, #111827 0%, #1e3a8a 100%)',
              color: '#fff',
              padding: '3rem 2.5rem',
              border: 'none',
            }}
          >
            <div className="hero-grid" style={{ gap: '2rem' }}>
              <div>
                <div className="section-eyebrow" style={{ color: '#67e8f9' }}>Why Choose RideFlow</div>
                <h2 className="section-title" style={{ color: '#fff', textAlign: 'left' }}>
                  Transparent, reliable, and engineered for real workflows.
                </h2>
                <p style={{ color: '#cbd5e1', marginBottom: '1.5rem' }}>
                  Every status change, fare calculation, and booking confirmation is persisted in PostgreSQL and validated server-side.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link to="/register" className="btn btn-primary btn-lg">Create Rider Account</Link>
                  <Link to="/register/driver" className="btn btn-outline-light btn-lg">Become a Driver</Link>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {[
                  'No hidden charges — upfront base + per-km fare breakdown',
                  'Real driver assignment & strict ride state validation',
                  'Instant booking confirmation & cancellation syncing',
                  'Full paginated ride, booking, and transaction history',
                ].map((point) => (
                  <div
                    key={point}
                    className="flex items-center gap-3"
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      padding: '0.9rem 1.1rem',
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}
                  >
                    <CheckCircle2 size={20} color="#22d3ee" style={{ flexShrink: 0 }} />
                    <span className="text-sm font-medium">{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="logo" style={{ color: '#fff', marginBottom: '0.85rem' }}>
                <span className="logo-badge"><Car size={20} /></span>
                <span>RideFlow</span>
              </div>
              <p className="text-sm" style={{ color: '#94a3b8', maxWidth: 280 }}>
                Full-stack Ride Booking platform built with React, Vite, Spring Boot, Hibernate/JPA, and PostgreSQL.
              </p>
            </div>
            <div>
              <h4>Platform</h4>
              <div className="flex flex-col gap-2 text-sm">
                <a href="/#how-it-works">How It Works</a>
                <a href="/#features">Features</a>
                <a href="/#why-us">Why Choose Us</a>
              </div>
            </div>
            <div>
              <h4>Accounts</h4>
              <div className="flex flex-col gap-2 text-sm">
                <Link to="/login">Sign In</Link>
                <Link to="/register">Register as Rider</Link>
                <Link to="/register/driver">Register as Driver</Link>
              </div>
            </div>
            <div>
              <h4>Contact</h4>
              <div className="flex flex-col gap-2 text-sm" style={{ color: '#94a3b8' }}>
                <span>support@rideflow.local</span>
                <span>Mon–Sun · 24/7 Support</span>
                <span>Pune, India</span>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} RideFlow. All rights reserved.</span>
            <span>Built with React &amp; Spring Boot</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
