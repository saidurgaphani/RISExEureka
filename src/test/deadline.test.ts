import { describe, it, expect } from 'vitest';
import { EVENT_CONFIG, isRegistrationClosed } from '../config/event.config';

describe('Event Deadline Enforcement', () => {
  it('correctly reports open before the configured deadline', () => {
    // 2026-08-21 (today)
    const beforeDeadline = new Date('2026-08-21T12:00:00+05:30');
    expect(isRegistrationClosed(beforeDeadline)).toBe(false);
  });

  it('correctly reports closed after the configured deadline', () => {
    // 2026-10-01
    const afterDeadline = new Date('2026-10-01T00:00:01+05:30');
    expect(isRegistrationClosed(afterDeadline)).toBe(true);
  });

  it('has valid authoritative event constants', () => {
    expect(EVENT_CONFIG.REQUIRED_NEC_ID).toBe('NEC2685106');
    expect(EVENT_CONFIG.MAX_TEAM_SIZE).toBe(3);
    expect(EVENT_CONFIG.MIN_TEAM_SIZE).toBe(1);
    expect(EVENT_CONFIG.RUBRIC.length).toBe(8);
  });
});
