import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, CreditCard, RefreshCw, X } from 'lucide-react';
import { bookingApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import ConfirmModal from '../../components/ConfirmModal';

export default function UserBookingsPage() {
  const toast = useToast();
  const [data, setData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [txModal, setTxModal] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadBookings = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingApi.getHistory({ page: targetPage, size: 10 });
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadBookings(page);
  }, [page, loadBookings]);

  const handleConfirmBooking = async (booking) => {
    setActionLoading(true);
    try {
      await bookingApi.confirm(booking.id);
      toast.success(`Booking ${booking.bookingCode} confirmed!`);
      loadBookings(page);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewTransaction = async (booking) => {
    try {
      const res = await bookingApi.getTransaction(booking.id);
      setTxModal({ booking, tx: res.data, missing: false });
    } catch (err) {
      if (err.response?.status === 404) {
        setTxModal({ booking, tx: null, missing: true });
      } else {
        toast.error(extractApiError(err));
      }
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setActionLoading(true);
    try {
      await bookingApi.cancel(cancelTarget.id);
      toast.success(`Booking ${cancelTarget.bookingCode} cancelled.`);
      setCancelTarget(null);
      loadBookings(page);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Booking History &amp; Transactions</h1>
          <p className="text-sm text-muted">Manage your ride bookings and inspect payment statuses</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => loadBookings(page)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading bookings..." />
        ) : data.content.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No bookings yet"
            description="Create a booking during ride checkout to track payment status here."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking Code</th>
                    <th>Ride</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((b) => (
                    <tr key={b.id}>
                      <td className="font-semibold text-sm">{b.bookingCode}</td>
                      <td>
                        <div className="text-sm font-medium">{b.rideCode}</div>
                        <div className="text-xs text-muted">{b.source} &rarr; {b.destination}</div>
                      </td>
                      <td className="text-sm">{b.paymentMethod}</td>
                      <td className="font-semibold">{formatCurrency(b.amount)}</td>
                      <td><StatusBadge status={b.bookingStatus} /></td>
                      <td className="text-xs text-muted">{formatDateTime(b.createdAt)}</td>
                      <td>
                        <div className="flex gap-2 flex-wrap">
                          {b.bookingStatus === 'PENDING' && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleConfirmBooking(b)}
                              disabled={actionLoading}
                            >
                              Confirm
                            </button>
                          )}
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleViewTransaction(b)}>
                            <CreditCard size={14} /> Tx
                          </button>
                          {['PENDING', 'CONFIRMED'].includes(b.bookingStatus) && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ color: '#dc2626', borderColor: '#fecaca' }}
                              onClick={() => setCancelTarget(b)}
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

      {/* Transaction Details Modal */}
      {txModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-box">
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ fontSize: '1.1rem' }}>Transaction Details</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTxModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="text-sm text-muted mb-3">Booking: <strong>{txModal.booking.bookingCode}</strong></div>
            {txModal.missing ? (
              <div className="alert alert-info">
                No transaction record created yet. Confirm the booking to initialize payment tracking.
              </div>
            ) : (
              <div className="flex flex-col gap-3" style={{ background: '#f8fafc', padding: '1rem', borderRadius: 10 }}>
                <div className="flex justify-between">
                  <span className="text-sm text-muted">Transaction ID</span>
                  <span className="font-semibold">#{txModal.tx.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted">Method</span>
                  <span className="font-semibold">{txModal.tx.transactionType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted">Amount</span>
                  <span className="font-semibold">{formatCurrency(txModal.tx.amount)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted">Payment Status</span>
                  <StatusBadge status={txModal.tx.paymentStatus} />
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted">Created At</span>
                  <span className="text-sm">{formatDateTime(txModal.tx.createdAt)}</span>
                </div>
              </div>
            )}
            <div className="flex mt-4" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setTxModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        message={`Cancel booking ${cancelTarget?.bookingCode}? This will also cancel the linked active ride.`}
        confirmLabel="Yes, Cancel Booking"
        loading={actionLoading}
        onConfirm={handleCancelBooking}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
