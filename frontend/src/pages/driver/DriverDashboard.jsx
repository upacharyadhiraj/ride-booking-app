import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  CheckCircle2,
  Clock,
  IndianRupee,
  Navigation,
  Play,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { driverApi, rideApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ConfirmModal from '../../components/ConfirmModal';

export default function DriverDashboard() {
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [rides, setRides] = useState([]);
  const [totalRides, setTotalRides] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [busyRideId, setBusyRideId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, ridesRes] = await Promise.all([
        driverApi.getMe(),
        driverApi.getMyRides({ page: 0, size: 50 }),
      ]);
      setProfile(meRes.data);
      setRides(ridesRes.data.content || []);
      setTotalRides(ridesRes.data.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load driver dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleAvailability = async () => {
    if (!profile) return;
    const nextStatus = profile.driverStatus === 'OFFLINE' ? 'AVAILABLE' : 'OFFLINE';
    setTogglingStatus(true);
    try {
      const res = await driverApi.updateMyAvailability(nextStatus);
      setProfile(res.data);
      toast.success(`Availability updated to ${res.data.driverStatus}`);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setTogglingStatus(false);
    }
  };

  const runRideAction = async (rideId, actionFn, successMsg) => {
    setBusyRideId(rideId);
    try {
      await actionFn();
      toast.success(successMsg);
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusyRideId(null);
    }
  };

  const handleReject = async (reason) => {
    if (!rejectTarget) return;
    await runRideAction(
      rejectTarget.id,
      () => rideApi.reject(rejectTarget.id, reason),
      `Ride ${rejectTarget.rideCode} rejected.`
    );
    setRejectTarget(null);
  };

  if (loading) return <LoadingSpinner label="Loading driver dashboard..." fullHeight />;

  const incomingRides = rides.filter((r) => r.rideStatus === 'REQUESTED');
  const activeRides = rides.filter((r) => r.rideStatus === 'ACCEPTED' || r.rideStatus === 'IN_PROGRESS');
  const completedRides = rides.filter((r) => r.rideStatus === 'COMPLETED');
  const totalEarnings = completedRides.reduce((sum, r) => sum + Number(r.finalFare ?? r.fare ?? 0), 0);
  const isOnline = profile?.driverStatus !== 'OFFLINE';

  return (
    <div className="flex flex-col gap-6">
      {/* Header Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #4c1d95 100%)',
          color: '#fff',
          border: 'none',
          padding: '2rem',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <StatusBadge status={profile?.driverStatus} />
              {profile?.vehicle && (
                <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#e2e8f0' }}>
                  {profile.vehicle.vehicleType} &middot; {profile.vehicle.vehicleNo}
                </span>
              )}
            </div>
            <h1 style={{ color: '#fff', fontSize: '1.85rem', fontWeight: 800 }}>
              {profile?.name}
            </h1>
            <p className="text-sm mt-1" style={{ color: '#ddd6fe' }}>
              {profile?.vehicle?.model ? `${profile.vehicle.model} (${profile.vehicle.color || 'Standard'})` : 'Driver Portal'}
            </p>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="toggle-switch" style={{ background: 'rgba(255,255,255,0.1)', padding: '0.6rem 1rem', borderRadius: 12 }}>
              <span className="text-sm font-semibold">{isOnline ? 'Online' : 'Offline'}</span>
              <button
                type="button"
                className={`toggle-track ${isOnline ? 'on' : ''}`}
                disabled={togglingStatus || profile?.driverStatus === 'BUSY'}
                onClick={handleToggleAvailability}
                aria-label="Toggle driver online/offline status"
                title={profile?.driverStatus === 'BUSY' ? 'Finish active ride before going offline' : 'Toggle availability'}
              >
                <span className="toggle-thumb" />
              </button>
            </div>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={loadData}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Incoming Requests</div>
            <div className="stat-value">{incomingRides.length}</div>
          </div>
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Clock size={24} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Active Rides</div>
            <div className="stat-value">{activeRides.length}</div>
          </div>
          <div className="stat-icon" style={{ background: '#f0f9ff', color: '#0284c7' }}>
            <Navigation size={24} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Completed Rides</div>
            <div className="stat-value">{completedRides.length}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Completed Earnings</div>
            <div className="stat-value">{formatCurrency(totalEarnings)}</div>
            <div className="text-xs text-muted">From {totalRides} assigned rides</div>
          </div>
          <div className="stat-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
            <IndianRupee size={24} />
          </div>
        </div>
      </div>

      {/* Incoming Ride Requests */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incoming Ride Requests</h2>
          <span className="badge badge-warning">{incomingRides.length} pending</span>
        </div>
        {incomingRides.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No incoming ride requests"
            description="Stay AVAILABLE to receive ride assignments from passengers."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {incomingRides.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between flex-wrap gap-4"
                style={{ padding: '1rem', border: '1px solid #fde68a', background: '#fffbeb', borderRadius: 12 }}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm">{r.rideCode}</span>
                    <StatusBadge status={r.rideStatus} />
                  </div>
                  <div className="font-semibold">{r.source} &rarr; {r.destination}</div>
                  <div className="text-xs text-muted mt-1">
                    Passenger: {r.userName} &middot; {r.distanceKm} km &middot; Est. Fare: <strong>{formatCurrency(r.estimatedFare)}</strong>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={busyRideId === r.id}
                    onClick={() => runRideAction(r.id, () => rideApi.accept(r.id), `Ride ${r.rideCode} accepted!`)}
                  >
                    <ThumbsUp size={15} /> Accept
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busyRideId === r.id}
                    onClick={() => setRejectTarget(r)}
                  >
                    <ThumbsDown size={15} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Assigned Rides */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Assigned Active Rides</h2>
          <span className="badge badge-info">{activeRides.length} active</span>
        </div>
        {activeRides.length === 0 ? (
          <EmptyState icon={Car} title="No active trip in progress" description="Accepted rides appear here so you can start and complete them." />
        ) : (
          <div className="flex flex-col gap-3">
            {activeRides.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between flex-wrap gap-4"
                style={{ padding: '1rem', border: '1px solid #bae6fd', background: '#f0f9ff', borderRadius: 12 }}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm">{r.rideCode}</span>
                    <StatusBadge status={r.rideStatus} />
                  </div>
                  <div className="font-semibold">{r.source} &rarr; {r.destination}</div>
                  <div className="text-xs text-muted mt-1">
                    Passenger: {r.userName} &middot; {r.distanceKm} km &middot; Fare: <strong>{formatCurrency(r.fare)}</strong>
                  </div>
                </div>
                <div className="flex gap-2">
                  {r.rideStatus === 'ACCEPTED' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyRideId === r.id}
                      onClick={() => runRideAction(r.id, () => rideApi.start(r.id), `Ride ${r.rideCode} started!`)}
                    >
                      <Play size={15} /> Start Ride
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={busyRideId === r.id}
                    onClick={() => runRideAction(r.id, () => rideApi.complete(r.id), `Ride ${r.rideCode} completed!`)}
                  >
                    <CheckCircle2 size={15} /> Complete Ride
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Ride History */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Completed / Past Rides</h2>
          <Link to="/driver/rides" className="text-sm font-semibold" style={{ color: '#2563eb' }}>
            Full history &rarr;
          </Link>
        </div>
        {rides.length === 0 ? (
          <p className="text-sm text-muted">No rides assigned yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Passenger</th>
                  <th>Route</th>
                  <th>Fare</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {rides.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-sm">{r.rideCode}</td>
                    <td className="text-sm">{r.userName}</td>
                    <td className="text-sm">{r.source} &rarr; {r.destination}</td>
                    <td className="font-semibold">{formatCurrency(r.finalFare ?? r.estimatedFare)}</td>
                    <td><StatusBadge status={r.rideStatus} /></td>
                    <td className="text-xs text-muted">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Reject Ride Request"
        message={`Reject ride ${rejectTarget?.rideCode}? It will become unassigned for the passenger.`}
        confirmLabel="Reject Ride"
        withReason
        reasonPlaceholder="e.g., Traffic delay or too far"
        loading={busyRideId === rejectTarget?.id}
        onConfirm={handleReject}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
