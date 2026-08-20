import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Home, ArrowLeft, Compass, HelpCircle, FileText, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import FluidFlowGrid from '../components/ui/fluid-flow-grid';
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
    <FluidFlowGrid className="not-found-flow-wrapper">
      <div className="not-found-page">
        <div className="not-found-container animate-fade-in-up">
          {/* Status Badge */}
          <div className="not-found-badge">
            <Compass size={14} className="not-found-badge__icon" />
            <span>ERROR 404 • UNKNOWN DESTINATION</span>
          </div>

          {/* Large Heroic Code */}
          <h1 className="not-found-code">404</h1>

          {/* Title & Description */}
          <h2 className="not-found-title">Lost in the Flow?</h2>
          <p className="not-found-desc">
            The page you are looking for doesn't exist, has been moved, or is temporarily unavailable. Let's get you back on track.
          </p>

          {/* Primary Action Buttons */}
          <div className="not-found-actions">
            <Button
              variant="primary"
              onClick={() => navigate(getHomePath())}
              icon={<Home size={18} />}
            >
              {appUser ? 'Go to Dashboard' : 'Back to Homepage'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate(-1)}
              icon={<ArrowLeft size={18} />}
            >
              Go Back
            </Button>
          </div>

          {/* Quick Helpful Links Strip */}
          <div className="not-found-quick-links">
            <span className="not-found-quick-links__title">Helpful Shortcuts</span>
            <div className="not-found-quick-links__grid">
              <Link to="/#how-it-works" className="not-found-link-item">
                <FileText size={15} />
                <span>How It Works</span>
              </Link>
              <Link to="/#eligibility" className="not-found-link-item">
                <Sparkles size={15} />
                <span>Eligibility</span>
              </Link>
              <Link to="/#faq" className="not-found-link-item">
                <HelpCircle size={15} />
                <span>FAQ</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </FluidFlowGrid>
  );
};

export default NotFound;
