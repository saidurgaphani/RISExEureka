import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, LogOut, User } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import './Navbar.css';

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, appUser, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminRoute = location.pathname.startsWith('/admin');
  // Only show admin navigation when the user is actually an admin
  const showAdminNav = isAdminRoute && appUser?.role === 'admin';

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleNavClick = (e: React.MouseEvent, targetHash?: string) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const lenis = (window as any).__lenis;
      if (!targetHash) {
        if (lenis) {
          lenis.scrollTo(0, { duration: 1.0 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        window.history.pushState(null, '', '/');
      } else {
        const element = document.querySelector(targetHash) as HTMLElement | null;
        if (element) {
          if (lenis) {
            lenis.scrollTo(element, { offset: -72, duration: 1.2 });
          } else {
            const y = element.getBoundingClientRect().top + window.pageYOffset - 72;
            window.scrollTo({ top: y, behavior: 'smooth' });
          }
          window.history.pushState(null, '', `/${targetHash}`);
        }
      }
    }
    setMobileOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar__inner container">
        <Link to="/" onClick={(e) => handleNavClick(e)} className="navbar__logo">
          <span className="navbar__logo-text">RISE</span>
          <span className="navbar__logo-accent">×</span>
          <span className="navbar__logo-text">Eureka!</span>
        </Link>

        {/* Desktop nav */}
        <nav className="navbar__nav">
          {!showAdminNav && (
            <>
              <Link to="/" onClick={(e) => handleNavClick(e)} className="navbar__link">Home</Link>
              <Link to="/#how-it-works" onClick={(e) => handleNavClick(e, '#how-it-works')} className="navbar__link">How It Works</Link>
              <Link to="/#faq" onClick={(e) => handleNavClick(e, '#faq')} className="navbar__link">FAQ</Link>
            </>
          )}
          {showAdminNav && (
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
              <Link
                to={appUser?.role === 'admin' ? '/admin' : appUser?.role === 'judge' ? '/judge' : '/dashboard'}
                className="navbar__user-btn"
              >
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
            {!showAdminNav ? (
              <>
                <Link to="/" onClick={(e) => handleNavClick(e)} className="navbar__mobile-link">Home</Link>
                <Link to="/#how-it-works" onClick={(e) => handleNavClick(e, '#how-it-works')} className="navbar__mobile-link">How It Works</Link>
                <Link to="/#faq" onClick={(e) => handleNavClick(e, '#faq')} className="navbar__mobile-link">FAQ</Link>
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
                <Link
                  to={appUser?.role === 'admin' ? '/admin' : appUser?.role === 'judge' ? '/judge' : '/dashboard'}
                  className="navbar__mobile-link"
                >
                  Dashboard
                </Link>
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
