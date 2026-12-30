import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Car,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  Receipt,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_BY_ROLE = {
  USER: [
    { to: '/user/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/user/book', label: 'Book a Ride', icon: Navigation },
    { to: '/user/rides', label: 'Ride History', icon: History },
    { to: '/user/bookings', label: 'Bookings', icon: ClipboardList },
    { to: '/user/profile', label: 'Profile', icon: UserIcon },
  ],
  DRIVER: [
    { to: '/driver/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/driver/rides', label: 'Ride History', icon: History },
    { to: '/driver/profile', label: 'Profile & Vehicle', icon: Car },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/drivers', label: 'Drivers', icon: Car },
    { to: '/admin/rides', label: 'Rides', icon: Navigation },
    { to: '/admin/bookings', label: 'Bookings & Tx', icon: Receipt },
  ],
};

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const items = NAV_BY_ROLE[role] || [];
  const portalLabel = role === 'ADMIN' ? 'Admin Console' : role === 'DRIVER' ? 'Driver Portal' : 'Rider Portal';

  const handleLogout = () => {
    logout(true);
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Dashboard navigation">
        <div className="sidebar-header">
          <Link to="/" className="sidebar-logo" onClick={() => setSidebarOpen(false)}>
            <span className="logo-badge" style={{ width: 34, height: 34 }}>
              <Car size={18} />
            </span>
            <span>RideFlow</span>
          </Link>
          <button
            type="button"
            className="sidebar-toggle"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="text-xs font-semibold" style={{ padding: '1rem 1.25rem 0.25rem', color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          {portalLabel}
        </div>

        <nav className="sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="flex items-center gap-3 mb-4" style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.9rem',
                color: '#fff',
                flexShrink: 0,
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="font-semibold text-sm" style={{ color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div className="text-xs" style={{ color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.role}
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-outline-light w-full btn-sm" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              {role === 'ADMIN' && <ShieldCheck size={18} color="#7c3aed" />}
              <span className="font-bold" style={{ color: '#111827' }}>{portalLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="badge badge-info">{user?.role}</span>
            <span className="text-sm text-muted" style={{ display: 'inline-block' }}>
              {user?.email}
            </span>
          </div>
        </header>

        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
