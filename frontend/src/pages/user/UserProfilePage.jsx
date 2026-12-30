import { useEffect, useState } from 'react';
import { Save, User } from 'lucide-react';
import { userApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';

export default function UserProfilePage() {
  const { updateUserSummary } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', contactNo: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await userApi.getMe();
        setProfile(res.data);
        setForm({ name: res.data.name, contactNo: String(res.data.contactNo) });
      } catch (err) {
        setError(extractApiError(err, 'Failed to load profile.'));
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

    setSaving(true);
    try {
      const res = await userApi.updateMe({ name: form.name.trim(), contactNo: Number(form.contactNo.trim()) });
      setProfile(res.data);
      updateUserSummary({ name: res.data.name });
      toast.success('Profile updated successfully!');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." fullHeight />;

  return (
    <div className="flex flex-col gap-6" style={{ maxWidth: 680 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>My Profile</h1>
        <p className="text-sm text-muted">View and update your passenger account information</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="flex items-center gap-4 mb-6">
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <User size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>{profile?.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-muted">{profile?.email}</span>
              <StatusBadge status={profile?.role} />
            </div>
          </div>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="prof-name">Full Name</label>
              <input id="prof-name" className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-phone">Contact Number</label>
              <input id="prof-phone" className="form-input" maxLength={10} value={form.contactNo} onChange={(e) => setForm((f) => ({ ...f, contactNo: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prof-email">Email Address (read-only)</label>
            <input id="prof-email" className="form-input" value={profile?.email || ''} disabled style={{ background: '#f1f5f9' }} />
          </div>
          <div className="flex justify-between text-xs text-muted pt-2" style={{ borderTop: '1px solid #e2e8f0' }}>
            <span>Joined: {formatDateTime(profile?.createdAt)}</span>
            <span>Last updated: {formatDateTime(profile?.updatedAt)}</span>
          </div>
          <div className="flex" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner" /> Saving...</> : <><Save size={16} /> Save Changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
