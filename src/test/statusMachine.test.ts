import { describe, it, expect } from 'vitest';
import type { ApplicationStatus } from '../lib/database.types';

// State machine transition validation helper
const VALID_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  draft: ['submitted'],
  submitted: ['verification_pending', 'verified', 'ineligible', 'under_review', 'shortlisted'],
  verification_pending: ['verified', 'ineligible', 'under_review'],
  verified: ['eligible', 'shortlisted', 'ineligible', 'under_review'],
  eligible: ['shortlisted', 'not_shortlisted', 'ineligible'],
  under_review: ['eligible', 'shortlisted', 'not_shortlisted', 'ineligible'],
  shortlisted: ['pitch_completed', 'finalist', 'winner'],
  not_shortlisted: ['shortlisted'], // Allow admin appeal promotion
  ineligible: ['verified', 'under_review'], // Allow admin correction
  pitch_completed: ['finalist', 'winner'],
  finalist: ['winner'],
  winner: [],
};

function isValidTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  if (from === to) return true;
  const allowed = VALID_TRANSITIONS[from];
  return Boolean(allowed && allowed.includes(to));
}

describe('Application Lifecycle State Machine', () => {
  it('allows valid sequential promotions', () => {
    expect(isValidTransition('draft', 'submitted')).toBe(true);
    expect(isValidTransition('submitted', 'shortlisted')).toBe(true);
    expect(isValidTransition('shortlisted', 'pitch_completed')).toBe(true);
    expect(isValidTransition('pitch_completed', 'winner')).toBe(true);
  });

  it('rejects invalid state jumps', () => {
    expect(isValidTransition('draft', 'winner')).toBe(false);
    expect(isValidTransition('draft', 'shortlisted')).toBe(false);
    expect(isValidTransition('winner', 'draft')).toBe(false);
  });
});
