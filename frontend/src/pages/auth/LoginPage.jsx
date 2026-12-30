import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { getHomePathForRole, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${user.name}!`);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="flex flex-col items-center mb-6" style={{ textAlign: 'center' }}>
          <span className="logo-badge mb-4" style={{ width: 48, height: 48, borderRadius: 14 }}>
            <Car size={24} />
          </span>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Sign in to RideFlow</h1>
          <p className="text-sm text-muted mt-1">
            Sign in with your Rider, Driver, or Admin account
          </p>
        </div>

        {error && <div className="alert alert-error mb-4" role="alert">{error}</div>}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={18} className="input-icon" />
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: '2.5rem' }}
                required
              />
              <button
                type="button"
                className="input-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-full mt-2" disabled={submitting}>
            {submitting ? <><span className="spinner" /> Signing in...</> : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-sm text-muted" style={{ textAlign: 'center' }}>
          New to RideFlow?{' '}
          <Link to="/register" className="font-semibold" style={{ color: '#2563eb' }}>
            Create Rider Account
          </Link>
          <div className="mt-2">
            Want to drive?{' '}
            <Link to="/register/driver" className="font-semibold" style={{ color: '#7c3aed' }}>
              Register as Driver
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
