import { useCallback, useEffect, useState } from 'react';
import { Navigation, RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/services';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

const STATUS_FILTERS = ['', 'REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'];

export default function AdminRidesPage() {
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (p = page, status = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: p, size: 15, ...(status ? { status } : {}) };
      const res = await adminApi.getRides(params);
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load rides.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load(page, statusFilter);
  }, [page, statusFilter, load]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Ride Management</h1>
          <p className="text-sm text-muted">Monitor all rides across passengers and drivers</p>
        </div>
        <div className="flex gap-2 items-center">
          <select
            className="form-select"
            style={{ width: 'auto' }}
            aria-label="Filter rides by status"
            value={statusFilter}
            onChange={(e) => {
              setPage(0);
              setStatusFilter(e.target.value);
            }}
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s || 'ALL'} value={s}>{s || 'All Statuses'}</option>
            ))}
          </select>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => load(page, statusFilter)}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading rides..." />
        ) : data.content.length === 0 ? (
          <EmptyState icon={Navigation} title="No rides match this filter" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Passenger</th>
                    <th>Driver</th>
                    <th>Route</th>
                    <th>Vehicle</th>
                    <th>Fare</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((r) => (
                    <tr key={r.id}>
                      <td className="font-semibold text-sm">{r.rideCode}</td>
                      <td className="text-sm">{r.userName}</td>
                      <td className="text-sm">{r.driverName || <span className="text-muted">—</span>}</td>
                      <td className="text-sm">{r.source} &rarr; {r.destination}</td>
                      <td className="text-sm">{r.vehicleType}</td>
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
