import React from 'react';
import './Badge.css';

export type BadgeVariant = 'success' | 'attention' | 'warning' | 'critical' | 'promo-yellow' | 'neutral';

interface BadgeProps {
  variant: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant, children, className = '' }) => {
  return (
    <span className={`badge badge--${variant} ${className}`}>
      {children}
    </span>
  );
};
