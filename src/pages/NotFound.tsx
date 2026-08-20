import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import './NotFound.css';

export const NotFound: React.FC = () => {
  const navigate = useNavigate();
  const { appUser } = useAuth();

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
    <div className="not-found-page">
      <div className="not-found-container animate-fade-in-up">
        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">Page Not Found</h2>
        <p className="not-found-desc">
          The page you requested doesn't exist or has been moved.
        </p>

        <div className="not-found-actions">
          <Button
            variant="primary"
            onClick={() => navigate(getHomePath())}
            icon={<Home size={18} />}
          >
            {appUser ? 'Go to Dashboard' : 'Back to Home'}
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

export default NotFound;
