import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  Sliders,
  ExternalLink,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import './AdminLayout.css';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Overview',
    path: '/admin',
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: 'Registrations',
    path: '/admin/registrations',
    icon: Users,
  },
  {
    label: 'Data Export',
    path: '/admin/export',
    icon: FileSpreadsheet,
  },
  {
    label: 'Settings & Jury',
    path: '/admin/settings',
    icon: Sliders,
  },
];

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const isNavActive = (item: NavItem) => {
    if (item.exact) {
      return location.pathname === item.path;
    }
    return location.pathname.startsWith(item.path);
  };

  // Breadcrumb generator
  const getBreadcrumbs = () => {
    const segments = location.pathname.split('/').filter(Boolean);
    const crumbs = [{ label: 'Admin', path: '/admin' }];

    if (segments.length > 1) {
      if (segments[1] === 'registrations') {
        crumbs.push({ label: 'Registrations', path: '/admin/registrations' });
        if (segments[2]) {
          crumbs.push({ label: 'Team Details', path: location.pathname });
        }
      } else if (segments[1] === 'export') {
        crumbs.push({ label: 'Data Export', path: '/admin/export' });
      } else if (segments[1] === 'settings') {
        crumbs.push({ label: 'Settings & Jury', path: '/admin/settings' });
      }
    }
    return crumbs;
  };

  return (
    <div className="admin-root">
      {/* Mobile Sidebar Overlay Backdrop */}
      {sidebarOpen && (
        <div
          className="admin-sidebar__backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ============================================================
          Admin Sidebar
          ============================================================ */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar--open' : ''}`}>
        {/* Brand Header */}
        <div className="admin-sidebar__header">
          <Link
            to="/admin"
            className="admin-sidebar__brand"
            onClick={() => setSidebarOpen(false)}
          >
            <div className="admin-sidebar__logo-badge">
              <ShieldCheck size={18} className="admin-sidebar__logo-icon" />
            </div>
            <div className="admin-sidebar__brand-text">
              <span className="admin-sidebar__brand-title">RISE <span className="admin-sidebar__brand-accent">×</span> Eureka!</span>
              <span className="admin-sidebar__brand-tag">Admin Console</span>
            </div>
          </Link>
          <button
            className="admin-sidebar__close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="admin-sidebar__nav-wrapper">
          <div className="admin-sidebar__section-label">Main Navigation</div>
          <nav className="admin-sidebar__nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`admin-sidebar__nav-item ${active ? 'admin-sidebar__nav-item--active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={18} className="admin-sidebar__nav-icon" />
                  <span className="admin-sidebar__nav-label">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="admin-sidebar__section-label" style={{ marginTop: '24px' }}>Portals</div>
          <nav className="admin-sidebar__nav">
            <Link
              to="/"
              className="admin-sidebar__nav-item"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={18} className="admin-sidebar__nav-icon" />
              <span className="admin-sidebar__nav-label">Public Website</span>
            </Link>
          </nav>
        </div>

        {/* User Profile & Sign Out Footer */}
        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__user-card">
            <div className="admin-sidebar__avatar">
              <UserIcon size={16} />
            </div>
            <div className="admin-sidebar__user-info">
              <span className="admin-sidebar__user-name" title={user?.email || 'Admin'}>
                {user?.email ? user.email.split('@')[0] : 'Administrator'}
              </span>
              <span className="admin-sidebar__user-badge">Super Admin</span>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="admin-sidebar__signout-btn"
            title="Sign Out of Admin Console"
            aria-label="Sign Out"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ============================================================
          Main Content Shell
          ============================================================ */}
      <div className="admin-main">
        {/* Admin Topbar */}
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              className="admin-topbar__hamburger"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar menu"
            >
              <Menu size={22} />
            </button>

            {/* Breadcrumb Path */}
            <nav className="admin-topbar__breadcrumbs" aria-label="Breadcrumb">
              {getBreadcrumbs().map((crumb, idx, arr) => (
                <React.Fragment key={crumb.path}>
                  {idx > 0 && <ChevronRight size={14} className="admin-topbar__crumb-separator" />}
                  {idx === arr.length - 1 ? (
                    <span className="admin-topbar__crumb admin-topbar__crumb--active">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link to={crumb.path} className="admin-topbar__crumb">
                      {crumb.label}
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="admin-topbar__right">
            <div className="admin-topbar__status-chip">
              <span className="admin-topbar__status-dot" />
              <span className="admin-topbar__status-text">Production Live</span>
            </div>

            <div className="admin-topbar__profile-pill">
              <div className="admin-topbar__profile-avatar">
                {user?.email ? user.email.charAt(0).toUpperCase() : 'A'}
              </div>
              <span className="admin-topbar__profile-email">
                {user?.email || 'admin@nrtec.ac.in'}
              </span>
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="admin-content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
