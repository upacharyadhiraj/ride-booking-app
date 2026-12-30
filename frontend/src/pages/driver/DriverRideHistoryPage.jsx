import { useCallback, useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { driverApi } from '../../api/services';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

export default function DriverRideHistoryPage() {
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRides = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await driverApi.getMyRides({ page: targetPage, size: 10 });
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load driver ride history.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadRides(page);
  }, [page, loadRides]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Driver Ride History</h1>
          <p className="text-sm text-muted">Complete list of rides assigned to you</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => loadRides(page)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading ride history..." />
        ) : data.content.length === 0 ? (
          <EmptyState icon={History} title="No rides assigned yet" description="Accepted and completed trips will appear here." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Passenger</th>
                    <th>Route</th>
                    <th>Distance</th>
                    <th>Fare</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((r) => (
                    <tr key={r.id}>
                      <td className="font-semibold text-sm">{r.rideCode}</td>
                      <td className="text-sm">{r.userName}</td>
                      <td className="text-sm">{r.source} &rarr; {r.destination}</td>
                      <td className="text-sm">{r.distanceKm} km</td>
                      <td className="font-semibold">{formatCurrency(r.finalFare ?? r.estimatedFare)}</td>
                      <td><StatusBadge status={r.rideStatus} /></td>
                      <td className="text-xs text-muted">{formatDateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
