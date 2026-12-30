import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  withReason = false,
  reasonLabel = 'Reason (optional)',
  reasonPlaceholder = 'Enter a short reason...',
  loading = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="modal-box">
        <div className="flex items-center justify-between mb-2">
          <h3 id="confirm-modal-title" style={{ fontSize: '1.15rem' }}>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-muted mb-4">{message}</p>
        {withReason && (
          <div className="form-group mb-4">
            <label className="form-label" htmlFor="modal-reason">{reasonLabel}</label>
            <input
              id="modal-reason"
              className="form-input"
              maxLength={255}
              placeholder={reasonPlaceholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}
        <div className="flex justify-between gap-3" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-${variant}`}
            onClick={() => onConfirm(reason.trim())}
            disabled={loading}
          >
            {loading && <span className="spinner" style={{ width: 15, height: 15 }} />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
