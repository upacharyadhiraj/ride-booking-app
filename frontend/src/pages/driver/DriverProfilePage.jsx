import { useEffect, useState } from 'react';
import { Car, Save } from 'lucide-react';
import { driverApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDateTime, VEHICLE_TYPES } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';

export default function DriverProfilePage() {
  const { updateUserSummary } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    contactNo: '',
    vehicleNo: '',
    vehicleType: 'SEDAN',
    model: '',
    color: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await driverApi.getMe();
        const d = res.data;
        setProfile(d);
        setForm({
          name: d.name,
          contactNo: String(d.contactNo),
          vehicleNo: d.vehicle?.vehicleNo || '',
          vehicleType: d.vehicle?.vehicleType || 'SEDAN',
          model: d.vehicle?.model || '',
          color: d.vehicle?.color || '',
        });
      } catch (err) {
        setError(extractApiError(err, 'Failed to load driver profile.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!/^\d{10}$/.test(form.contactNo.trim())) {
      setError('Enter a valid 10-digit contact number.');
      return;
    }
    if (!/^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/.test(form.vehicleNo.trim().toUpperCase())) {
      setError('Vehicle number format must match e.g. MH12AB1234.');
      return;
    }

    setSaving(true);
    try {
      const res = await driverApi.updateMe({
        name: form.name.trim(),
        contactNo: Number(form.contactNo.trim()),
        vehicle: {
          vehicleNo: form.vehicleNo.trim().toUpperCase(),
          vehicleType: form.vehicleType,
          model: form.model.trim() || null,
          color: form.color.trim() || null,
        },
      });
      setProfile(res.data);
      updateUserSummary({ name: res.data.name });
      toast.success('Driver profile and vehicle updated!');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading driver profile..." fullHeight />;

  return (
    <div className="flex flex-col gap-6" style={{ maxWidth: 740 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Driver Profile &amp; Vehicle</h1>
        <p className="text-sm text-muted">Keep your contact details and vehicle information up to date</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #7c3aed, #2563eb)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Car size={26} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem' }}>{profile?.name}</h2>
              <span className="text-sm text-muted">{profile?.email}</span>
            </div>
          </div>
          <StatusBadge status={profile?.driverStatus} />
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="dp-name">Full Name</label>
              <input id="dp-name" className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dp-phone">Contact Number</label>
              <input id="dp-phone" className="form-input" maxLength={10} value={form.contactNo} onChange={(e) => setForm((f) => ({ ...f, contactNo: e.target.value }))} />
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
            <h3 className="font-bold text-sm mb-3">Vehicle Details</h3>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="dp-vno">Vehicle Number</label>
                <input
                  id="dp-vno"
                  className="form-input"
                  value={form.vehicleNo}
                  onChange={(e) => setForm((f) => ({ ...f, vehicleNo: e.target.value.toUpperCase() }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="dp-vtype">Vehicle Type</label>
                <select id="dp-vtype" className="form-select" value={form.vehicleType} onChange={(e) => setForm((f) => ({ ...f, vehicleType: e.target.value }))}>
                  {VEHICLE_TYPES.map((vt) => <option key={vt} value={vt}>{vt}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="dp-model">Model</label>
                <input id="dp-model" className="form-input" value={form.model} onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="dp-color">Color</label>
                <input id="dp-color" className="form-input" value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="flex justify-between text-xs text-muted pt-2" style={{ borderTop: '1px solid #e2e8f0' }}>
            <span>Joined: {formatDateTime(profile?.createdAt)}</span>
            <span>Updated: {formatDateTime(profile?.updatedAt)}</span>
          </div>

          <div className="flex" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner" /> Saving...</> : <><Save size={16} /> Save Profile</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
