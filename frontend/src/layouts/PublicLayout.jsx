import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Car, Menu, X } from 'lucide-react';
import { getHomePathForRole, useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout(true);
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="logo" onClick={closeMenu}>
            <span className="logo-badge">
              <Car size={20} />
            </span>
            <span>RideFlow</span>
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <a href="/#how-it-works" className="nav-link">How It Works</a>
            <a href="/#features" className="nav-link">Features</a>
            <a href="/#why-us" className="nav-link">Why Choose Us</a>
            <Link to="/register/driver" className="nav-link">Drive With Us</Link>
          </nav>

          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <Link to={getHomePathForRole(role)} className="btn btn-primary btn-sm">
                  Go to Dashboard ({user?.role})
                </Link>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
          <a href="/#how-it-works" className="nav-link" onClick={closeMenu}>How It Works</a>
          <a href="/#features" className="nav-link" onClick={closeMenu}>Features</a>
          <a href="/#why-us" className="nav-link" onClick={closeMenu}>Why Choose Us</a>
          <Link to="/register/driver" className="nav-link" onClick={closeMenu}>Drive With Us</Link>
          <div className="flex flex-col gap-2 mt-2">
            {isAuthenticated ? (
              <>
                <Link to={getHomePathForRole(role)} className="btn btn-primary" onClick={closeMenu}>
                  Dashboard ({user?.role})
                </Link>
                <button type="button" className="btn btn-outline" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline" onClick={closeMenu}>Sign In</Link>
                <Link to="/register" className="btn btn-primary" onClick={closeMenu}>Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
    </div>
  );
}
