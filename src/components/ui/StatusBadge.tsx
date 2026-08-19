import React from 'react';
import { Badge, type BadgeVariant } from './Badge';
import type { ApplicationStatus, VerificationStatus } from '../../lib/database.types';

const STATUS_CONFIG: Record<string, { variant: BadgeVariant; label: string }> = {
  draft: { variant: 'neutral', label: 'Draft' },
  submitted: { variant: 'attention', label: 'Submitted' },
  verification_pending: { variant: 'warning', label: 'Verification Pending' },
  verified: { variant: 'success', label: 'Verified' },
  eligible: { variant: 'success', label: 'Eligible' },
  ineligible: { variant: 'critical', label: 'Ineligible' },
  under_review: { variant: 'attention', label: 'Under Review' },
  shortlisted: { variant: 'success', label: 'Shortlisted' },
  not_shortlisted: { variant: 'critical', label: 'Not Shortlisted' },
  pitch_completed: { variant: 'success', label: 'Pitch Completed' },
  finalist: { variant: 'promo-yellow', label: 'Finalist' },
  winner: { variant: 'promo-yellow', label: 'Winner' },
  pending: { variant: 'attention', label: 'Pending' },
  failed: { variant: 'critical', label: 'Failed' },
};

interface StatusBadgeProps {
  status: ApplicationStatus | VerificationStatus | string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const config = STATUS_CONFIG[status] || { variant: 'neutral' as BadgeVariant, label: status };
  return <Badge variant={config.variant} className={className}>{config.label}</Badge>;
};
