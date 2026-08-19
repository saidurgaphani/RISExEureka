-- =============================================================================
-- RISExEureka! Seed Data
-- Migration 003: Default event configuration per PRD §59
-- =============================================================================

INSERT INTO events (
  name,
  registration_start,
  registration_deadline,
  max_team_size,
  required_nec_id,
  pitch_duration_minutes,
  qa_duration_minutes,
  min_shortlist_target,
  is_active
) VALUES (
  'RISExEureka!',
  NOW(),
  '2026-08-20T23:59:59+05:30',
  3,
  'NEC2685106',
  2,
  3,
  20,
  true
);
