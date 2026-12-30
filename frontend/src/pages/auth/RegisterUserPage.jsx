import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[*&%$#@!+=]).{8,20}$/;

export default function RegisterUserPage() {
  const { registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', contactNo: '' });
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
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await registerUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        contactNo: Number(form.contactNo.trim()),
      });
      toast.success('Account created successfully!');
      navigate('/user/dashboard', { replace: true });
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors) setFieldErrors(serverErrors);
      setApiError(extractApiError(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="mb-6" style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Create Rider Account</h1>
          <p className="text-sm text-muted mt-1">Join RideFlow and book rides in seconds</p>
        </div>

        {apiError && <div className="alert alert-error mb-4" role="alert">{apiError}</div>}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <div className="input-with-icon">
              <User size={18} className="input-icon" />
              <input id="reg-name" className={`form-input ${fieldErrors.name ? 'input-error' : ''}`} placeholder="Alice Sharma" value={form.name} onChange={update('name')} />
            </div>
            {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={18} className="input-icon" />
              <input id="reg-email" type="email" className={`form-input ${fieldErrors.email ? 'input-error' : ''}`} placeholder="alice@example.com" value={form.email} onChange={update('email')} />
            </div>
            {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">Contact Number</label>
            <div className="input-with-icon">
              <Phone size={18} className="input-icon" />
              <input id="reg-phone" type="tel" maxLength={10} className={`form-input ${fieldErrors.contactNo ? 'input-error' : ''}`} placeholder="9876543210" value={form.contactNo} onChange={update('contactNo')} />
            </div>
            {fieldErrors.contactNo && <span className="form-error">{fieldErrors.contactNo}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" />
              <input
                id="reg-password"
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
            {fieldErrors.password
              ? <span className="form-error">{fieldErrors.password}</span>
              : <span className="form-hint">8–20 chars, uppercase, lowercase, number &amp; special (*&amp;%$#@!+=)</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-full mt-2" disabled={submitting}>
            {submitting ? <><span className="spinner" /> Creating account...</> : 'Get Started'}
          </button>
        </form>

        <div className="mt-6 text-sm text-muted" style={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold" style={{ color: '#2563eb' }}>Sign In</Link>
          <div className="mt-2">
            Are you a driver?{' '}
            <Link to="/register/driver" className="font-semibold" style={{ color: '#7c3aed' }}>Register as Driver</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
