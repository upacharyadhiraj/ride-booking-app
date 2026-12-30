import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Car,
  Check,
  CheckCircle2,
  CreditCard,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { bookingApi, driverApi, fareApi, rideApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import {
  extractApiError,
  formatCurrency,
  PAYMENT_METHODS,
  POPULAR_LOCATIONS,
  VEHICLE_TYPES,
} from '../../utils/formatters';
import RouteCard from '../../components/RouteCard';
import VehicleIcon from '../../components/VehicleIcon';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';

const STEPS = [
  { id: 1, label: 'Pickup' },
  { id: 2, label: 'Destination' },
  { id: 3, label: 'Estimate Fare' },
  { id: 4, label: 'Confirm' },
  { id: 5, label: 'Status' },
  { id: 6, label: 'Driver' },
  { id: 7, label: 'Complete' },
];

export default function BookRidePage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const trackedRideId = searchParams.get('rideId');

  const [step, setStep] = useState(1);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [vehicleType, setVehicleType] = useState('SEDAN');
  const [autoAssignDriver, setAutoAssignDriver] = useState(true);
  const [createBookingNow, setCreateBookingNow] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');

  const [rates, setRates] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [activeRide, setActiveRide] = useState(null);
  const [activeBooking, setActiveBooking] = useState(null);
  const [transaction, setTransaction] = useState(null);
  const [availableDrivers, setAvailableDrivers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingTrack, setLoadingTrack] = useState(false);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const deriveStepFromRide = (ride) => {
    if (!ride) return 1;
    if (ride.rideStatus === 'COMPLETED' || ride.rideStatus === 'CANCELLED') return 7;
    if (ride.driverId || ride.rideStatus === 'ACCEPTED' || ride.rideStatus === 'IN_PROGRESS') return 6;
    return 5;
  };

  useEffect(() => {
    fareApi.getRates().then((res) => setRates(res.data)).catch(() => {});
  }, []);

  const refreshTrackedRide = useCallback(async (rideId) => {
    if (!rideId) return;
    setLoadingTrack(true);
    setError('');
    try {
      const rideRes = await rideApi.getById(rideId);
      const ride = rideRes.data;
      setActiveRide(ride);
      setSource(ride.source);
      setDestination(ride.destination);
      setVehicleType(ride.vehicleType);
      setStep(deriveStepFromRide(ride));

      // Load matching available drivers if ride has no driver yet or was rejected
      if (!ride.driverId && ['REQUESTED', 'REJECTED'].includes(ride.rideStatus)) {
        const dRes = await driverApi.getAvailable({ vehicleType: ride.vehicleType, page: 0, size: 10 });
        setAvailableDrivers(dRes.data.content || []);
      } else {
        setAvailableDrivers([]);
      }

      // Check linked booking in user's booking history
      const bRes = await bookingApi.getHistory({ page: 0, size: 50 });
      const linked = (bRes.data.content || []).find((b) => b.rideId === ride.id) || null;
      setActiveBooking(linked);
      if (linked) {
        try {
          const txRes = await bookingApi.getTransaction(linked.id);
          setTransaction(txRes.data);
        } catch {
          setTransaction(null);
        }
      } else {
        setTransaction(null);
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load ride status.'));
    } finally {
      setLoadingTrack(false);
    }
  }, []);

  useEffect(() => {
    if (trackedRideId) {
      refreshTrackedRide(trackedRideId);
    }
  }, [trackedRideId, refreshTrackedRide]);

  // Helper to attach known coordinates if user picks a preset location
  const buildLocationCoords = (src, dst) => {
    const p = POPULAR_LOCATIONS.find((l) => l.name.toLowerCase() === src.trim().toLowerCase());
    const d = POPULAR_LOCATIONS.find((l) => l.name.toLowerCase() === dst.trim().toLowerCase());
    if (p && d) {
      return { pickupLat: p.lat, pickupLng: p.lng, dropoffLat: d.lat, dropoffLng: d.lng };
    }
    return {};
  };

  const handleEstimateFare = async () => {
    setError('');
    if (!source.trim() || !destination.trim()) {
      setError('Both pickup and destination locations are required.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        source: source.trim(),
        destination: destination.trim(),
        vehicleType,
        ...buildLocationCoords(source, destination),
      };
      const res = await fareApi.estimate(payload);
      setEstimate(res.data);
      setStep(4);
    } catch (err) {
      setError(extractApiError(err, 'Could not calculate fare.'));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRide = async () => {
    setError('');
    setLoading(true);
    try {
      const payload = {
        source: source.trim(),
        destination: destination.trim(),
        vehicleType,
        autoAssignDriver,
        ...buildLocationCoords(source, destination),
      };
      const rideRes = await rideApi.request(payload);
      const createdRide = rideRes.data;
      setActiveRide(createdRide);
      toast.success(`Ride ${createdRide.rideCode} requested!`);

      if (createBookingNow) {
        const bkRes = await bookingApi.create({
          rideId: createdRide.id,
          paymentMethod,
          notes: notes.trim() || null,
        });
        const confirmedBk = await bookingApi.confirm(bkRes.data.id);
        setActiveBooking(confirmedBk.data);
        toast.success(`Booking ${confirmedBk.data.bookingCode} confirmed!`);
      }

      setSearchParams({ rideId: String(createdRide.id) });
      await refreshTrackedRide(createdRide.id);
    } catch (err) {
      setError(extractApiError(err, 'Failed to request ride.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAssignDriver = async (driverId = null) => {
    if (!activeRide) return;
    setLoading(true);
    try {
      const res = await rideApi.assignDriver(activeRide.id, driverId);
      setActiveRide(res.data);
      toast.success(res.data.driverName ? `Assigned driver ${res.data.driverName}` : 'Driver assigned!');
      await refreshTrackedRide(activeRide.id);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not assign a driver.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAndConfirmBooking = async () => {
    if (!activeRide) return;
    setLoading(true);
    try {
      const bkRes = await bookingApi.create({
        rideId: activeRide.id,
        paymentMethod,
        notes: notes.trim() || null,
      });
      await bookingApi.confirm(bkRes.data.id);
      toast.success('Booking created and confirmed!');
      await refreshTrackedRide(activeRide.id);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async (reason) => {
    if (!activeRide) return;
    setCancelling(true);
    try {
      await rideApi.cancel(activeRide.id, reason);
      toast.success('Ride cancelled.');
      setCancelOpen(false);
      await refreshTrackedRide(activeRide.id);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCancelling(false);
    }
  };

  const resetFlow = () => {
    setSearchParams({});
    setActiveRide(null);
    setActiveBooking(null);
    setTransaction(null);
    setEstimate(null);
    setAvailableDrivers([]);
    setSource('');
    setDestination('');
    setNotes('');
    setError('');
    setStep(1);
  };

  if (loadingTrack && !activeRide) {
    return <LoadingSpinner label="Loading ride details..." fullHeight />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>
            {activeRide ? `Ride ${activeRide.rideCode}` : 'Book a Ride'}
          </h1>
          <p className="text-sm text-muted">
            {activeRide ? 'Live status synchronized with the Spring Boot backend' : 'Follow the steps below to estimate your fare and confirm your trip'}
          </p>
        </div>
        {activeRide && (
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => refreshTrackedRide(activeRide.id)} disabled={loadingTrack}>
              <RefreshCw size={15} /> Refresh Status
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={resetFlow}>
              Book Another Ride
            </button>
          </div>
        )}
      </div>

      {/* 7-Step Indicator */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div className="stepper" style={{ marginBottom: 0 }}>
          {STEPS.map((s) => {
            const isDone = step > s.id;
            const isActive = step === s.id;
            return (
              <div key={s.id} className={`stepper-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}>
                <span className="stepper-circle">
                  {isDone ? <Check size={14} /> : s.id}
                </span>
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="booking-grid">
        {/* Left: Active Step Panel */}
        <div className="card">
          {/* Step 1: Pickup */}
          {step === 1 && !activeRide && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <MapPin size={20} color="#06b6d4" />
                <h2 className="card-title">Step 1: Enter Pickup Location</h2>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="book-source">Pickup Location</label>
                <input
                  id="book-source"
                  className="form-input"
                  list="preset-locations"
                  placeholder="e.g., Pune Station"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {POPULAR_LOCATIONS.slice(0, 6).map((loc) => (
                  <button
                    key={loc.name}
                    type="button"
                    className={`btn btn-sm ${source === loc.name ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setSource(loc.name)}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-2" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (!source.trim()) {
                      setError('Please enter a pickup location.');
                      return;
                    }
                    setError('');
                    setStep(2);
                  }}
                >
                  Continue to Destination <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Destination */}
          {step === 2 && !activeRide && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <MapPin size={20} color="#7c3aed" />
                <h2 className="card-title">Step 2: Enter Destination</h2>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="book-dest">Destination</label>
                <input
                  id="book-dest"
                  className="form-input"
                  list="preset-locations"
                  placeholder="e.g., Pune Airport"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {POPULAR_LOCATIONS.filter((l) => l.name !== source).slice(0, 6).map((loc) => (
                  <button
                    key={loc.name}
                    type="button"
                    className={`btn btn-sm ${destination === loc.name ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setDestination(loc.name)}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-2">
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (!destination.trim()) {
                      setError('Please enter a destination.');
                      return;
                    }
                    setError('');
                    setStep(3);
                  }}
                >
                  Choose Vehicle &amp; Estimate <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Vehicle & Estimate Fare */}
          {step === 3 && !activeRide && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Calculator size={20} color="#2563eb" />
                <h2 className="card-title">Step 3: Choose Vehicle &amp; Calculate Fare</h2>
              </div>
              <div className="vehicle-grid">
                {VEHICLE_TYPES.map((vt) => (
                  <button
                    key={vt}
                    type="button"
                    className={`vehicle-option ${vehicleType === vt ? 'selected' : ''}`}
                    onClick={() => {
                      setVehicleType(vt);
                      setEstimate(null);
                    }}
                  >
                    <VehicleIcon type={vt} size={24} />
                    <span className="font-bold text-sm">{vt}</span>
                    <span className="text-xs text-muted">
                      {rates?.perKmRates?.[vt] != null ? `₹${rates.perKmRates[vt]}/km` : 'Rate on calc'}
                    </span>
                  </button>
                ))}
              </div>
              {rates && (
                <div className="alert alert-info text-sm">
                  Base fare: <strong>{formatCurrency(rates.baseFare)}</strong> &middot; Minimum fare:{' '}
                  <strong>{formatCurrency(rates.minimumFare)}</strong>
                </div>
              )}
              <div className="flex justify-between mt-2">
                <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button type="button" className="btn btn-primary" onClick={handleEstimateFare} disabled={loading}>
                  {loading ? <><span className="spinner" /> Estimating...</> : <>Calculate Fare <ArrowRight size={16} /></>}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Confirm Ride Request & Booking */}
          {step === 4 && !activeRide && estimate && (
            <div className="flex flex-col gap-4">
              <h2 className="card-title">Step 4: Confirm Ride Request</h2>
              <div className="grid-3" style={{ gap: '0.75rem' }}>
                <div style={{ padding: '0.85rem', background: '#f8fafc', borderRadius: 10 }}>
                  <div className="text-xs text-muted">Distance</div>
                  <div className="font-bold">{estimate.distanceKm} km</div>
                </div>
                <div style={{ padding: '0.85rem', background: '#f8fafc', borderRadius: 10 }}>
                  <div className="text-xs text-muted">Rate</div>
                  <div className="font-bold">{formatCurrency(estimate.perKmRate)}/km</div>
                </div>
                <div style={{ padding: '0.85rem', background: '#eff6ff', borderRadius: 10 }}>
                  <div className="text-xs" style={{ color: '#2563eb' }}>Estimated Fare</div>
                  <div className="font-bold" style={{ color: '#1d4ed8', fontSize: '1.15rem' }}>
                    {formatCurrency(estimate.estimatedFare)}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoAssignDriver}
                  onChange={(e) => setAutoAssignDriver(e.target.checked)}
                />
                Automatically assign an available {vehicleType} driver
              </label>

              <label className="flex items-center gap-2 text-sm font-medium" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={createBookingNow}
                  onChange={(e) => setCreateBookingNow(e.target.checked)}
                />
                Create &amp; confirm booking immediately
              </label>

              {createBookingNow && (
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="pay-method">Payment Method</label>
                    <select
                      id="pay-method"
                      className="form-select"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm} value={pm}>{pm}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="ride-notes">Pickup Note (optional)</label>
                    <input
                      id="ride-notes"
                      className="form-input"
                      placeholder="e.g., Call near main gate"
                      maxLength={255}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-between mt-2">
                <button type="button" className="btn btn-outline" onClick={() => setStep(3)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button type="button" className="btn btn-primary btn-lg" onClick={handleConfirmRide} disabled={loading}>
                  {loading ? <><span className="spinner" /> Booking...</> : 'Confirm & Request Ride'}
                </button>
              </div>
            </div>
          )}

          {/* Steps 5–7: Active / Completed / Cancelled Ride Tracker */}
          {activeRide && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="text-xs text-muted">RIDE STATUS</div>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusBadge status={activeRide.rideStatus} />
                    {activeRide.rejectionReason && (
                      <span className="text-xs text-muted">Reason: {activeRide.rejectionReason}</span>
                    )}
                    {activeRide.cancellationReason && (
                      <span className="text-xs text-muted">Reason: {activeRide.cancellationReason}</span>
                    )}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="text-xs text-muted">
                    {activeRide.finalFare != null ? 'FINAL FARE' : 'ESTIMATED FARE'}
                  </div>
                  <div className="font-bold" style={{ fontSize: '1.45rem', color: '#111827' }}>
                    {formatCurrency(activeRide.finalFare ?? activeRide.estimatedFare)}
                  </div>
                </div>
              </div>

              {/* Driver Info Panel */}
              <div style={{ padding: '1rem', borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div className="flex items-center gap-2 mb-2">
                  <Car size={18} color="#2563eb" />
                  <span className="font-bold text-sm">Assigned Driver Details</span>
                </div>
                {activeRide.driverId ? (
                  <div className="flex justify-between items-center flex-wrap gap-2">
                    <div>
                      <div className="font-semibold">{activeRide.driverName}</div>
                      <div className="text-sm text-muted">
                        Vehicle: <strong>{activeRide.vehicleNo || 'Registered'}</strong> &middot; {activeRide.vehicleType}
                      </div>
                    </div>
                    <span className="badge badge-info">Driver #{activeRide.driverId}</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted">
                      No driver assigned yet. {['REQUESTED', 'REJECTED'].includes(activeRide.rideStatus)
                        ? 'Assign an available driver below or try auto-assign.'
                        : ''}
                    </p>
                    {['REQUESTED', 'REJECTED'].includes(activeRide.rideStatus) && (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAssignDriver(null)} disabled={loading}>
                          Auto-Assign First Available
                        </button>
                        {availableDrivers.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleAssignDriver(d.id)}
                            disabled={loading}
                          >
                            Assign {d.name} ({d.vehicle?.vehicleNo})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Booking & Transaction Panel */}
              <div style={{ padding: '1rem', borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard size={18} color="#7c3aed" />
                  <span className="font-bold text-sm">Booking &amp; Payment Status</span>
                </div>
                {activeBooking ? (
                  <div className="flex justify-between items-center flex-wrap gap-3">
                    <div className="text-sm">
                      <div className="font-semibold">{activeBooking.bookingCode}</div>
                      <div className="text-muted">
                        Method: {activeBooking.paymentMethod} &middot; Amount: {formatCurrency(activeBooking.amount)}
                      </div>
                    </div>
                    <div className="flex gap-2 items-center">
                      <StatusBadge status={activeBooking.bookingStatus} />
                      {transaction && <StatusBadge status={transaction.paymentStatus} />}
                    </div>
                  </div>
                ) : ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'].includes(activeRide.rideStatus) ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <select className="form-select" style={{ width: 'auto' }} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                      {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                    </select>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateAndConfirmBooking} disabled={loading}>
                      Create &amp; Confirm Booking
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-muted">No booking linked to this ride.</p>
                )}
              </div>

              {activeRide.rideStatus === 'COMPLETED' && (
                <div className="alert alert-success">
                  <CheckCircle2 size={18} />
                  <span>
                    Trip completed! Final fare stored: <strong>{formatCurrency(activeRide.finalFare)}</strong>.
                  </span>
                </div>
              )}

              <div className="flex justify-between flex-wrap gap-3">
                <button type="button" className="btn btn-outline" onClick={() => navigate('/user/rides')}>
                  View Ride History
                </button>
                {['REQUESTED', 'ACCEPTED'].includes(activeRide.rideStatus) && (
                  <button type="button" className="btn btn-danger" onClick={() => setCancelOpen(true)}>
                    Cancel Ride
                  </button>
                )}
              </div>
            </div>
          )}

          <datalist id="preset-locations">
            {POPULAR_LOCATIONS.map((loc) => (
              <option key={loc.name} value={loc.name} />
            ))}
          </datalist>
        </div>

        {/* Right: Visual Route Summary (No fake live map) */}
        <div className="flex flex-col gap-4">
          <RouteCard
            title={activeRide ? `Ride ${activeRide.rideCode}` : 'Trip Preview'}
            source={source}
            destination={destination}
            vehicleType={vehicleType}
            distanceKm={activeRide?.distanceKm ?? estimate?.distanceKm}
            distanceMethod={estimate?.distanceMethod}
            estimatedFare={activeRide?.finalFare ?? activeRide?.estimatedFare ?? estimate?.estimatedFare}
          />
          <div className="card">
            <h3 className="card-title mb-2" style={{ fontSize: '0.95rem' }}>Distance &amp; Fare Calculation</h3>
            <p className="text-xs text-muted">
              Distances for preset city locations use the Haversine formula multiplied by a 1.25 road factor. Custom location names use our backend&apos;s deterministic route estimator—no fake GPS map is shown.
            </p>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Cancel Ride"
        message={`Cancel ride ${activeRide?.rideCode}? Any linked active booking will also be cancelled.`}
        confirmLabel="Yes, Cancel Ride"
        withReason
        reasonPlaceholder="Optional cancellation reason"
        loading={cancelling}
        onConfirm={handleCancelRide}
        onClose={() => setCancelOpen(false)}
      />
    </div>
  );
}
