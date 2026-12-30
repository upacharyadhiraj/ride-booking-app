import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError, VEHICLE_TYPES } from '../../utils/formatters';

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[*&%$#@!+=]).{8,20}$/;
const VEHICLE_NO_REGEX = /^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/;

export default function RegisterDriverPage() {
  const { registerDriver } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    contactNo: '',
    vehicleNo: '',
    vehicleType: 'SEDAN',
    model: '',
    color: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!PASSWORD_REGEX.test(form.password)) {
      errs.password = '8–20 chars with uppercase, lowercase, digit & special (*&%$#@!+=).';
    }
    if (!/^\d{10}$/.test(form.contactNo.trim())) errs.contactNo = 'Enter a valid 10-digit mobile number.';
    if (!VEHICLE_NO_REGEX.test(form.vehicleNo.trim().toUpperCase())) {
      errs.vehicleNo = 'Format: e.g. MH12AB1234';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await registerDriver({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        contactNo: Number(form.contactNo.trim()),
        vehicle: {
          vehicleNo: form.vehicleNo.trim().toUpperCase(),
          vehicleType: form.vehicleType,
          model: form.model.trim() || null,
          color: form.color.trim() || null,
        },
      });
      toast.success('Driver account registered successfully!');
      navigate('/driver/dashboard', { replace: true });
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors) setFieldErrors(serverErrors);
      setApiError(extractApiError(err, 'Driver registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="mb-6" style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Become a RideFlow Driver</h1>
          <p className="text-sm text-muted mt-1">Register your account and vehicle details to start accepting rides</p>
        </div>

        {apiError && <div className="alert alert-error mb-4" role="alert">{apiError}</div>}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="drv-name">Full Name</label>
              <div className="input-with-icon">
                <User size={18} className="input-icon" />
                <input id="drv-name" className={`form-input ${fieldErrors.name ? 'input-error' : ''}`} placeholder="Ravi Kumar" value={form.name} onChange={update('name')} />
              </div>
              {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="drv-phone">Contact Number</label>
              <div className="input-with-icon">
                <Phone size={18} className="input-icon" />
                <input id="drv-phone" type="tel" maxLength={10} className={`form-input ${fieldErrors.contactNo ? 'input-error' : ''}`} placeholder="9876543211" value={form.contactNo} onChange={update('contactNo')} />
              </div>
              {fieldErrors.contactNo && <span className="form-error">{fieldErrors.contactNo}</span>}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="drv-email">Email Address</label>
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input id="drv-email" type="email" className={`form-input ${fieldErrors.email ? 'input-error' : ''}`} placeholder="ravi@example.com" value={form.email} onChange={update('email')} />
              </div>
              {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="drv-password">Password</label>
              <div className="input-with-icon">
                <Lock size={18} className="input-icon" />
                <input
                  id="drv-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
                  placeholder="Strong@123"
                  value={form.password}
                  onChange={update('password')}
                  style={{ paddingRight: '2.5rem' }}
                />
                <button type="button" className="input-toggle" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', marginTop: '0.25rem' }}>
            <div className="flex items-center gap-2 mb-3">
              <Car size={18} color="#2563eb" />
              <span className="font-bold text-sm">Vehicle Details</span>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="drv-vno">Vehicle Number</label>
                <input
                  id="drv-vno"
                  className={`form-input ${fieldErrors.vehicleNo || fieldErrors['vehicle.vehicleNo'] ? 'input-error' : ''}`}
                  placeholder="MH12AB1234"
                  value={form.vehicleNo}
                  onChange={(e) => setForm((f) => ({ ...f, vehicleNo: e.target.value.toUpperCase() }))}
                />
                {(fieldErrors.vehicleNo || fieldErrors['vehicle.vehicleNo']) && (
                  <span className="form-error">{fieldErrors.vehicleNo || fieldErrors['vehicle.vehicleNo']}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="drv-vtype">Vehicle Type</label>
                <select id="drv-vtype" className="form-select" value={form.vehicleType} onChange={update('vehicleType')}>
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt} value={vt}>{vt}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="drv-model">Model (optional)</label>
                <input id="drv-model" className="form-input" placeholder="Honda City" value={form.model} onChange={update('model')} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="drv-color">Color (optional)</label>
                <input id="drv-color" className="form-input" placeholder="Silver" value={form.color} onChange={update('color')} />
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-full mt-2" disabled={submitting}>
            {submitting ? <><span className="spinner" /> Registering...</> : 'Register Driver Account'}
          </button>
        </form>

        <div className="mt-6 text-sm text-muted" style={{ textAlign: 'center' }}>
          Already registered?{' '}
          <Link to="/login" className="font-semibold" style={{ color: '#2563eb' }}>Sign In</Link>
        </div>
      </div>
    </div>
  );
}
