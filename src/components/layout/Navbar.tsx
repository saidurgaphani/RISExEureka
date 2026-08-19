import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, LogOut, User } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import './Navbar.css';

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminRoute = location.pathname.startsWith('/admin');

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar__inner container">
        <Link to="/" className="navbar__logo">
          <img
            src="/rise.jpeg"
            alt="RISE Logo"
            className="navbar__logo-img"
            style={{ width: '28px', height: '28px', borderRadius: '6px', objectFit: 'cover', marginRight: '6px' }}
          />
          <span className="navbar__logo-text">RISE</span>
          <span className="navbar__logo-accent">×</span>
          <span className="navbar__logo-text">Eureka!</span>
        </Link>

        {/* Desktop nav */}
        <nav className="navbar__nav">
          {!isAdminRoute && (
            <>
              <Link to="/" className="navbar__link">Home</Link>
              <a href="/#how-it-works" className="navbar__link">How It Works</a>
              <a href="/#faq" className="navbar__link">FAQ</a>
            </>
          )}
          {isAdminRoute && (
            <>
              <Link to="/admin" className="navbar__link">Dashboard</Link>
              <Link to="/admin/registrations" className="navbar__link">Registrations</Link>
              <Link to="/admin/export" className="navbar__link">Export</Link>
              <Link to="/admin/settings" className="navbar__link">Settings</Link>
            </>
          )}
        </nav>

        <div className="navbar__actions">
          {user ? (
            <div className="navbar__user-menu">
              <Link to={isAdminRoute ? '/admin' : '/dashboard'} className="navbar__user-btn">
                <User size={18} />
                <span className="navbar__user-name">{user.email?.split('@')[0]}</span>
              </Link>
              <button onClick={handleSignOut} className="navbar__signout" aria-label="Sign out">
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="navbar__auth-btns">
              <Button variant="ghost" onClick={() => navigate('/login')}>Log in</Button>
              <Button variant="primary" onClick={() => navigate('/signup')}>Register</Button>
            </div>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="navbar__hamburger"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="navbar__mobile-drawer" onClick={() => setMobileOpen(false)}>
          <nav className="navbar__mobile-nav">
            {!isAdminRoute ? (
              <>
                <Link to="/" className="navbar__mobile-link">Home</Link>
                <a href="/#how-it-works" className="navbar__mobile-link">How It Works</a>
                <a href="/#faq" className="navbar__mobile-link">FAQ</a>
              </>
            ) : (
              <>
                <Link to="/admin" className="navbar__mobile-link">Dashboard</Link>
                <Link to="/admin/registrations" className="navbar__mobile-link">Registrations</Link>
                <Link to="/admin/export" className="navbar__mobile-link">Export</Link>
                <Link to="/admin/settings" className="navbar__mobile-link">Settings</Link>
              </>
            )}
            <hr className="navbar__mobile-divider" />
            {user ? (
              <>
                <Link to={isAdminRoute ? '/admin' : '/dashboard'} className="navbar__mobile-link">Dashboard</Link>
                <button onClick={handleSignOut} className="navbar__mobile-link navbar__mobile-link--danger">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="navbar__mobile-link">Log in</Link>
                <Link to="/signup" className="navbar__mobile-link navbar__mobile-link--primary">Register</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
