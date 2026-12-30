import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Receipt, RefreshCw, X } from 'lucide-react';
import { adminApi, bookingApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

export default function AdminBookingsPage() {
  const toast = useToast();
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [txMap, setTxMap] = useState({});
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [txModal, setTxModal] = useState(null);

  const load = useCallback(async (p = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getBookings({ page: p, size: 15 });
      const items = res.data.content || [];
      setData(res.data);

      // Fetch real transaction info per booking via GET /api/bookings/{id}/transaction
      const entries = await Promise.all(
        items.map(async (b) => {
          try {
            const txRes = await bookingApi.getTransaction(b.id);
            return [b.id, txRes.data];
          } catch {
            return [b.id, null];
          }
        })
      );
      setTxMap(Object.fromEntries(entries));
    } catch (err) {
      setError(extractApiError(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const openTx = async (booking) => {
    const cached = txMap[booking.id];
    if (cached !== undefined) {
      setTxModal({ booking, tx: cached });
      return;
    }
    try {
      const txRes = await bookingApi.getTransaction(booking.id);
      setTxModal({ booking, tx: txRes.data });
    } catch (err) {
      if (err.response?.status === 404) {
        setTxModal({ booking, tx: null });
      } else {
        toast.error(extractApiError(err));
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Bookings &amp; Transactions</h1>
          <p className="text-sm text-muted">Track bookings alongside their linked payment transaction statuses</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => load(page)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading bookings and transactions..." />
        ) : data.content.length === 0 ? (
          <EmptyState icon={Receipt} title="No bookings found" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking Code</th>
                    <th>Passenger</th>
                    <th>Ride</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Booking Status</th>
                    <th>Payment Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((b) => {
                    const tx = txMap[b.id];
                    return (
                      <tr key={b.id}>
                        <td className="font-semibold text-sm">{b.bookingCode}</td>
                        <td className="text-sm">{b.userName}</td>
                        <td className="text-sm">{b.rideCode}</td>
                        <td className="text-sm">{b.paymentMethod}</td>
                        <td className="font-semibold">{formatCurrency(b.amount)}</td>
                        <td><StatusBadge status={b.bookingStatus} /></td>
                        <td>
                          {tx ? <StatusBadge status={tx.paymentStatus} /> : <span className="text-xs text-muted">None yet</span>}
                        </td>
                        <td>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openTx(b)}>
                            <CreditCard size={14} /> Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} />
          </>
        )}
      </div>

      {txModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-box">
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ fontSize: '1.1rem' }}>Transaction Record</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTxModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="text-sm text-muted mb-3">Booking: <strong>{txModal.booking.bookingCode}</strong></div>
            {txModal.tx ? (
              <div className="flex flex-col gap-3" style={{ background: '#f8fafc', padding: '1rem', borderRadius: 10 }}>
                <div className="flex justify-between"><span className="text-sm text-muted">Transaction ID</span><strong>#{txModal.tx.id}</strong></div>
                <div className="flex justify-between"><span className="text-sm text-muted">Method</span><strong>{txModal.tx.transactionType}</strong></div>
                <div className="flex justify-between"><span className="text-sm text-muted">Amount</span><strong>{formatCurrency(txModal.tx.amount)}</strong></div>
                <div className="flex justify-between items-center"><span className="text-sm text-muted">Status</span><StatusBadge status={txModal.tx.paymentStatus} /></div>
                <div className="flex justify-between"><span className="text-sm text-muted">Created</span><span className="text-sm">{formatDateTime(txModal.tx.createdAt)}</span></div>
              </div>
            ) : (
              <div className="alert alert-info">No transaction record exists for this booking yet.</div>
            )}
            <div className="flex mt-4" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setTxModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
