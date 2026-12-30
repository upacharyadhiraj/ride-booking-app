import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Car, CheckCircle2, ClipboardList, Clock, Navigation, RefreshCw } from 'lucide-react';
import { bookingApi, driverApi, rideApi, userApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ConfirmModal from '../../components/ConfirmModal';

export default function UserDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [rides, setRides] = useState([]);
  const [rideTotal, setRideTotal] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, ridesRes, bookingsRes, driversRes] = await Promise.all([
        userApi.getMe(),
        rideApi.getHistory({ page: 0, size: 5 }),
        bookingApi.getHistory({ page: 0, size: 5 }),
        driverApi.getAvailable({ page: 0, size: 6 }),
      ]);
      setProfile(meRes.data);
      setRides(ridesRes.data.content || []);
      setRideTotal(ridesRes.data.totalElements || 0);
      setBookings(bookingsRes.data.content || []);
      setBookingTotal(bookingsRes.data.totalElements || 0);
      setAvailableDrivers(driversRes.data.content || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCancelRide = async (reason) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await rideApi.cancel(cancelTarget.id, reason);
      toast.success(`Ride ${cancelTarget.rideCode} cancelled.`);
      setCancelTarget(null);
      loadDashboard();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your dashboard..." fullHeight />;

  const completedCount = rides.filter((r) => r.rideStatus === 'COMPLETED').length;
  const activeRide = rides.find((r) => ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'].includes(r.rideStatus));

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #111827 0%, #1d4ed8 100%)',
          color: '#fff',
          border: 'none',
          padding: '2rem',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <p className="text-sm" style={{ color: '#bfdbfe' }}>Welcome back</p>
            <h1 style={{ color: '#fff', fontSize: '1.85rem', fontWeight: 800, marginTop: '0.2rem' }}>
              {profile?.name || user?.name}
            </h1>
            <p className="text-sm mt-2" style={{ color: '#dbeafe' }}>
              Ready for your next trip? Estimate your fare and book a verified ride in seconds.
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button type="button" className="btn btn-outline-light" onClick={loadDashboard}>
              <RefreshCw size={16} /> Refresh
            </button>
            <Link to="/user/book" className="btn" style={{ background: '#fff', color: '#111827' }}>
              <Navigation size={16} /> Book a Ride
            </Link>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Rides</div>
            <div className="stat-value">{rideTotal}</div>
          </div>
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <Navigation size={24} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Bookings</div>
            <div className="stat-value">{bookingTotal}</div>
          </div>
          <div className="stat-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
            <ClipboardList size={24} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Recent Completed</div>
            <div className="stat-value">{completedCount}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Available Drivers</div>
            <div className="stat-value">{availableDrivers.length}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ecfeff', color: '#06b6d4' }}>
            <Car size={24} />
          </div>
        </div>
      </div>

      {/* Active Ride Highlight */}
      {activeRide && (
        <div className="card" style={{ borderLeft: '4px solid #2563eb' }}>
          <div className="flex justify-between items-center flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock size={16} color="#2563eb" />
                <span className="font-bold text-sm">Active Ride: {activeRide.rideCode}</span>
                <StatusBadge status={activeRide.rideStatus} />
              </div>
              <p className="font-semibold">
                {activeRide.source} &rarr; {activeRide.destination}
              </p>
              <p className="text-sm text-muted mt-1">
                {activeRide.vehicleType} &middot; {activeRide.distanceKm} km &middot; {formatCurrency(activeRide.fare)}
                {activeRide.driverName ? ` · Driver: ${activeRide.driverName} (${activeRide.vehicleNo || 'N/A'})` : ' · Waiting for driver assignment'}
              </p>
            </div>
            <div className="flex gap-2">
              <Link to={`/user/book?rideId=${activeRide.id}`} className="btn btn-primary btn-sm">
                Track Ride <ArrowRight size={15} />
              </Link>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: '#dc2626', borderColor: '#fecaca' }}
                onClick={() => setCancelTarget(activeRide)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent Rides + Available Drivers */}
      <div className="booking-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Rides</h2>
            <Link to="/user/rides" className="text-sm font-semibold" style={{ color: '#2563eb' }}>
              View all &rarr;
            </Link>
          </div>
          {rides.length === 0 ? (
            <EmptyState
              icon={Navigation}
              title="No rides yet"
              description="Book your first ride to see your trip history here."
              action={<Link to="/user/book" className="btn btn-primary btn-sm">Book a Ride</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Route</th>
                    <th>Fare</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rides.map((r) => (
                    <tr key={r.id}>
                      <td className="font-semibold text-sm">{r.rideCode}</td>
                      <td>
                        <div className="text-sm font-medium">{r.source} &rarr; {r.destination}</div>
                        <div className="text-xs text-muted">{r.vehicleType} &middot; {formatDateTime(r.createdAt)}</div>
                      </td>
                      <td className="font-semibold">{formatCurrency(r.finalFare ?? r.estimatedFare)}</td>
                      <td><StatusBadge status={r.rideStatus} /></td>
                      <td>
                        {['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'].includes(r.rideStatus) ? (
                          <Link to={`/user/book?rideId=${r.id}`} className="btn btn-outline btn-sm">Track</Link>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Available Drivers</h2>
              <span className="badge badge-success">{availableDrivers.length} online</span>
            </div>
            {availableDrivers.length === 0 ? (
              <EmptyState
                icon={Car}
                title="No drivers available right now"
                description="You can still request a ride and assign a driver once one comes online."
              />
            ) : (
              <div className="flex flex-col gap-3">
                {availableDrivers.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between"
                    style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: 10 }}
                  >
                    <div>
                      <div className="font-semibold text-sm">{d.name}</div>
                      <div className="text-xs text-muted">
                        {d.vehicle?.vehicleType || 'Vehicle'} &middot; {d.vehicle?.vehicleNo || 'N/A'}
                        {d.vehicle?.model ? ` · ${d.vehicle.model}` : ''}
                      </div>
                    </div>
                    <StatusBadge status={d.driverStatus} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Recent Bookings</h2>
              <Link to="/user/bookings" className="text-sm font-semibold" style={{ color: '#2563eb' }}>
                View all &rarr;
              </Link>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-muted">No bookings created yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {bookings.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between"
                    style={{ padding: '0.65rem 0.75rem', background: '#f8fafc', borderRadius: 8 }}
                  >
                    <div>
                      <div className="font-semibold text-sm">{b.bookingCode}</div>
                      <div className="text-xs text-muted">{b.paymentMethod} &middot; {formatCurrency(b.amount)}</div>
                    </div>
                    <StatusBadge status={b.bookingStatus} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Ride"
        message={`Are you sure you want to cancel ride ${cancelTarget?.rideCode}?`}
        confirmLabel="Yes, Cancel Ride"
        withReason
        reasonPlaceholder="e.g., Change of plans"
        loading={cancelling}
        onConfirm={handleCancelRide}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
