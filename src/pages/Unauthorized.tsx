import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldOff, Home, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import './Unauthorized.css';

/**
 * 403 — Access Denied page.
 * Shown when an authenticated user attempts to access a resource
 * their role does not permit. Distinct from 404 (page not found).
 */
export const Unauthorized: React.FC = () => {
  const navigate = useNavigate();
  const { appUser } = useAuth();

  // Role-appropriate home destination
  const getHomePath = () => {
    if (!appUser) return '/';
    switch (appUser.role) {
      case 'admin':
        return '/admin';
      case 'judge':
        return '/judge';
      default:
        return '/dashboard';
    }
  };

  return (
    <div className="unauthorized-page">
      <div className="unauthorized-container">
        <div className="unauthorized-icon">
          <ShieldOff size={32} />
        </div>
        <h1 className="unauthorized-code">403</h1>
        <h2 className="unauthorized-title">Access Denied</h2>
        <p className="unauthorized-desc">
          You don't have permission to access this page. If you believe this is a mistake, please contact the event organizers.
        </p>

        <div className="unauthorized-actions">
          <Button
            variant="primary"
            onClick={() => navigate(getHomePath())}
            icon={<Home size={18} />}
          >
            Go to Dashboard
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate(-1)}
            icon={<ArrowLeft size={18} />}
          >
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
