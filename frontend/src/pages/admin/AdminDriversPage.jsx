import { useCallback, useEffect, useState } from 'react';
import { Car, RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/services';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

export default function AdminDriversPage() {
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (p = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getDrivers({ page: p, size: 15 });
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load drivers.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load(page);
  }, [page, load]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Driver Management</h1>
          <p className="text-sm text-muted">Registered drivers, vehicle details, and availability status</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => load(page)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading drivers..." />
        ) : data.content.length === 0 ? (
          <EmptyState icon={Car} title="No drivers registered" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Driver</th>
                    <th>Email</th>
                    <th>Vehicle</th>
                    <th>Status</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((d) => (
                    <tr key={d.id}>
                      <td className="font-semibold">#{d.id}</td>
                      <td>
                        <div className="font-medium">{d.name}</div>
                        <div className="text-xs text-muted">{d.contactNo}</div>
                      </td>
                      <td className="text-sm">{d.email}</td>
                      <td>
                        <div className="text-sm font-medium">{d.vehicle?.vehicleNo || '—'}</div>
                        <div className="text-xs text-muted">
                          {d.vehicle?.vehicleType || '—'}{d.vehicle?.model ? ` · ${d.vehicle.model}` : ''}
                        </div>
                      </td>
                      <td><StatusBadge status={d.driverStatus} /></td>
                      <td className="text-xs text-muted">{formatDateTime(d.createdAt)}</td>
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
