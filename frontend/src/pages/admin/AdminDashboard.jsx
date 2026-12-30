import { useCallback, useEffect, useState } from 'react';
import { Car, Navigation, Receipt, RefreshCw, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '../../api/services';
import { extractApiError } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';

const PIE_COLORS = ['#f59e0b', '#0284c7', '#059669', '#dc2626'];

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getSummary();
      setSummary(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load admin dashboard summary.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) return <LoadingSpinner label="Loading admin overview..." fullHeight />;

  const rideStatusData = summary
    ? [
        { name: 'Requested', value: summary.requestedRides || 0 },
        { name: 'Accepted', value: summary.acceptedRides || 0 },
        { name: 'Completed', value: summary.completedRides || 0 },
        { name: 'Cancelled', value: summary.cancelledRides || 0 },
      ]
    : [];

  const overviewBarData = summary
    ? [
        { name: 'Users', count: summary.totalUsers || 0 },
        { name: 'Drivers', count: summary.totalDrivers || 0 },
        { name: 'Rides', count: summary.totalRides || 0 },
        { name: 'Bookings', count: summary.totalBookings || 0 },
      ]
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Admin Dashboard</h1>
          <p className="text-sm text-muted">Live metrics fetched directly from PostgreSQL via `/api/admin/summary`</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadSummary}>
          <RefreshCw size={15} /> Refresh Metrics
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Users</div>
                <div className="stat-value">{summary.totalUsers}</div>
              </div>
              <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                <Users size={24} />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Drivers</div>
                <div className="stat-value">{summary.totalDrivers}</div>
              </div>
              <div className="stat-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                <Car size={24} />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Rides</div>
                <div className="stat-value">{summary.totalRides}</div>
              </div>
              <div className="stat-icon" style={{ background: '#ecfeff', color: '#06b6d4' }}>
                <Navigation size={24} />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Bookings</div>
                <div className="stat-value">{summary.totalBookings}</div>
                <div className="text-xs text-muted">{summary.confirmedBookings} confirmed</div>
              </div>
              <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                <Receipt size={24} />
              </div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="card">
              <h2 className="card-title mb-4">Platform Entities Overview</h2>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={overviewBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h2 className="card-title mb-4">Ride Status Breakdown</h2>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={rideStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={95}
                      paddingAngle={3}
                      label
                    >
                      {rideStatusData.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center flex-wrap gap-4 text-xs mt-2">
                {rideStatusData.map((entry, idx) => (
                  <span key={entry.name} className="flex items-center gap-2">
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: PIE_COLORS[idx] }} />
                    {entry.name}: <strong>{entry.value}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
