import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Navigation, RefreshCw } from 'lucide-react';
import { rideApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import ConfirmModal from '../../components/ConfirmModal';

export default function UserRideHistoryPage() {
  const toast = useToast();
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRides = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await rideApi.getHistory({ page: targetPage, size: 10 });
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load ride history.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadRides(page);
  }, [page, loadRides]);

  const handleCancel = async (reason) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await rideApi.cancel(cancelTarget.id, reason);
      toast.success(`Ride ${cancelTarget.rideCode} cancelled.`);
      setCancelTarget(null);
      loadRides(page);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Ride History</h1>
          <p className="text-sm text-muted">All your requested, active, completed, and cancelled rides</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => loadRides(page)}>
            <RefreshCw size={15} /> Refresh
          </button>
          <Link to="/user/book" className="btn btn-primary btn-sm">
            <Navigation size={15} /> Book Ride
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading ride history..." />
        ) : data.content.length === 0 ? (
          <EmptyState
            icon={History}
            title="No rides found"
            description="When you book rides, they will appear here with full fare and status details."
            action={<Link to="/user/book" className="btn btn-primary btn-sm">Book Your First Ride</Link>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ride Code</th>
                    <th>Pickup &rarr; Destination</th>
                    <th>Vehicle</th>
                    <th>Distance</th>
                    <th>Fare</th>
                    <th>Driver</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((r) => (
                    <tr key={r.id}>
                      <td className="font-semibold text-sm">{r.rideCode}</td>
                      <td>
                        <div className="font-medium text-sm">{r.source}</div>
                        <div className="text-xs text-muted">&rarr; {r.destination}</div>
                      </td>
                      <td className="text-sm">{r.vehicleType}</td>
                      <td className="text-sm">{r.distanceKm} km</td>
                      <td className="font-semibold">
                        {formatCurrency(r.finalFare ?? r.estimatedFare)}
                        {r.finalFare != null && <div className="text-xs text-muted">Final</div>}
                      </td>
                      <td className="text-sm">{r.driverName || <span className="text-muted">Unassigned</span>}</td>
                      <td><StatusBadge status={r.rideStatus} /></td>
                      <td className="text-xs text-muted">{formatDateTime(r.createdAt)}</td>
                      <td>
                        <div className="flex gap-2">
                          <Link to={`/user/book?rideId=${r.id}`} className="btn btn-outline btn-sm">View</Link>
                          {['REQUESTED', 'ACCEPTED'].includes(r.rideStatus) && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ color: '#dc2626', borderColor: '#fecaca' }}
                              onClick={() => setCancelTarget(r)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Ride"
        message={`Cancel ride ${cancelTarget?.rideCode}?`}
        confirmLabel="Yes, Cancel"
        withReason
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
