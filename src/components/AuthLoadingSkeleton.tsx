import React from 'react';
import './AuthLoadingSkeleton.css';

/**
 * Neutral, role-agnostic loading indicator shown while auth state resolves.
 * Must NOT reveal any information about the page being loaded
 * (no admin sidebar, no judge panel structure, etc.).
 */
export const AuthLoadingSkeleton: React.FC = () => {
  return (
    <div className="auth-loading-skeleton">
      <div className="auth-loading-skeleton__inner">
        <div className="auth-loading-skeleton__spinner" />
        <span className="auth-loading-skeleton__text">Verifying access…</span>
      </div>
    </div>
  );
};
