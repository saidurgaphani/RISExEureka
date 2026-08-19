import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';
import './NotFound.css';

export const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="not-found-page">
      <div className="not-found-container animate-fade-in-up">
        <div className="not-found-badge">
          <ShieldAlert size={16} />
          <span>Error 404 • Access Denied</span>
        </div>

        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">Page Not Found</h2>
        <p className="not-found-desc">
          The page you requested doesn't exist, has been relocated, or you do not have authorized credentials to access this section.
        </p>

        <div className="not-found-actions">
          <Button
            variant="primary"
            onClick={() => navigate('/')}
            icon={<Home size={18} />}
          >
            Back to Home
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
