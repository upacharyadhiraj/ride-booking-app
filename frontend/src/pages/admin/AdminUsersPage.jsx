import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Users } from 'lucide-react';
import { adminApi } from '../../api/services';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

export default function AdminUsersPage() {
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (p = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getUsers({ page: p, size: 15 });
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load users.'));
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
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>User Management</h1>
          <p className="text-sm text-muted">All registered passenger and admin accounts</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => load(page)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading users..." />
        ) : data.content.length === 0 ? (
          <EmptyState icon={Users} title="No users found" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Contact</th>
                    <th>Role</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((u) => (
                    <tr key={u.id}>
                      <td className="font-semibold">#{u.id}</td>
                      <td className="font-medium">{u.name}</td>
                      <td className="text-sm">{u.email}</td>
                      <td className="text-sm">{u.contactNo}</td>
                      <td><StatusBadge status={u.role} /></td>
                      <td className="text-xs text-muted">{formatDateTime(u.createdAt)}</td>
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
