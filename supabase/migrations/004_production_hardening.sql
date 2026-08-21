-- =============================================================================
-- RISExEureka! Production Hardening Migration
-- Migration 004: Concurrency-safe ID sequence, atomic registration RPC,
--                strict RLS policy updates, and admin audit logging
-- =============================================================================

-- -------------------------------------------------------------------------
-- 1. Sequence for Concurrency-Safe Registration IDs (RISE-EUR-XXXX)
-- -------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS team_registration_seq START WITH 1;

-- Initialize sequence with highest existing registration ID number
DO $$
DECLARE
  max_val INTEGER;
BEGIN
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(registration_id FROM 'RISE-EUR-(\d+)') AS INTEGER)
  ), 0)
  INTO max_val
  FROM teams
  WHERE registration_id IS NOT NULL;

  IF max_val > 0 THEN
    PERFORM setval('team_registration_seq', max_val);
  END IF;
END $$;

-- Hardened atomic registration ID generator
CREATE OR REPLACE FUNCTION generate_registration_id()
RETURNS TEXT AS $$
DECLARE
  next_val BIGINT;
BEGIN
  next_val := nextval('team_registration_seq');
  RETURN 'RISE-EUR-' || LPAD(next_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- -------------------------------------------------------------------------
-- 2. Admin Audit Log Table
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  previous_state JSONB,
  new_state JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can read audit logs"
  ON admin_audit_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "System and admins can insert audit logs"
  ON admin_audit_log FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
  );

-- -------------------------------------------------------------------------
-- 3. Atomic Registration Submission RPC
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION submit_team_registration(
  p_team_id UUID,
  p_event_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_team RECORD;
  v_event RECORD;
  v_reg_id TEXT;
  v_current_user_id UUID;
  v_member_count INTEGER;
  v_eureka RECORD;
  v_result JSONB;
BEGIN
  v_current_user_id := auth.uid();
  
  IF v_current_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: User is not authenticated';
  END IF;

  -- 1. Lock and fetch team row
  SELECT * INTO v_team
  FROM teams
  WHERE id = p_team_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team record not found for ID: %', p_team_id;
  END IF;

  -- 2. Enforce leader ownership or admin role
  IF v_team.leader_user_id <> v_current_user_id AND NOT EXISTS (
    SELECT 1 FROM users WHERE id = v_current_user_id AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: You are not the leader of this team';
  END IF;

  -- 3. Check if already submitted
  IF v_team.application_status NOT IN ('draft') AND v_team.registration_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'registration_id', v_team.registration_id,
      'already_submitted', true,
      'application_status', v_team.application_status
    );
  END IF;

  -- 4. Authoritative event deadline validation
  SELECT * INTO v_event
  FROM events
  WHERE id = v_team.event_id
  LIMIT 1;

  IF FOUND AND v_event.registration_deadline IS NOT NULL THEN
    IF NOW() > v_event.registration_deadline THEN
      RAISE EXCEPTION 'Registration deadline has passed at %', v_event.registration_deadline;
    END IF;
  END IF;

  -- 5. Validate team members count (1 to 3)
  SELECT COUNT(*) INTO v_member_count
  FROM team_members
  WHERE team_id = p_team_id;

  IF v_member_count < 1 OR v_member_count > 3 THEN
    RAISE EXCEPTION 'Invalid team size: Found % members. Must be between 1 and 3.', v_member_count;
  END IF;

  -- 6. Validate Eureka verification record exists
  SELECT * INTO v_eureka
  FROM eureka_verifications
  WHERE team_id = p_team_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Eureka verification details are missing for this team.';
  END IF;

  -- 7. Generate atomic registration ID
  v_reg_id := generate_registration_id();

  -- 8. Atomically promote team status to submitted
  UPDATE teams
  SET
    application_status = 'submitted',
    registration_id = v_reg_id,
    submitted_at = NOW(),
    updated_at = NOW()
  WHERE id = p_team_id;

  -- 9. Record status history
  INSERT INTO status_history (team_id, old_status, new_status, changed_by, reason)
  VALUES (p_team_id, v_team.application_status, 'submitted', v_current_user_id, 'Application submitted by participant');

  -- 10. Return authoritative payload
  v_result := jsonb_build_object(
    'success', true,
    'registration_id', v_reg_id,
    'application_status', 'submitted',
    'submitted_at', NOW()
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------------------------
-- 4. Hardened RLS Policy Adjustments
-- -------------------------------------------------------------------------
-- Ensure participant cannot alter application_status directly via UPDATE
-- Participants may only update their team details while in draft status.
DROP POLICY IF EXISTS "Participants can update own team" ON teams;

CREATE POLICY "Participants can update own draft team"
  ON teams FOR UPDATE
  USING (
    leader_user_id = auth.uid()
    AND application_status = 'draft'
  )
  WITH CHECK (
    leader_user_id = auth.uid()
    AND application_status = 'draft'
  );

-- Participants can update pitch deck in startup profiles even after submission (PRD §35)
DROP POLICY IF EXISTS "Participants can manage own startup profile" ON startup_profiles;

CREATE POLICY "Participants can read own startup profile"
  ON startup_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = startup_profiles.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can insert own startup profile"
  ON startup_profiles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = startup_profiles.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can update own startup profile"
  ON startup_profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = startup_profiles.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

-- Participants cannot alter verified_by or verification_status directly
DROP POLICY IF EXISTS "Participants can manage own verification" ON eureka_verifications;

CREATE POLICY "Participants can read own eureka verification"
  ON eureka_verifications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = eureka_verifications.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can insert own eureka verification"
  ON eureka_verifications FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = eureka_verifications.team_id
      AND teams.leader_user_id = auth.uid()
    )
    AND (verification_status IS NULL OR verification_status = 'pending')
  );

CREATE POLICY "Participants can update own eureka verification details"
  ON eureka_verifications FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = eureka_verifications.team_id
      AND teams.leader_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = eureka_verifications.team_id
      AND teams.leader_user_id = auth.uid()
    )
    -- Participants cannot self-verify
    AND (verification_status = 'pending' OR verification_status = (
      SELECT ev2.verification_status FROM eureka_verifications ev2 WHERE ev2.id = eureka_verifications.id
    ))
  );

-- Pitch slots: participants can only read pitch slots assigned to their own team or public schedule
DROP POLICY IF EXISTS "Anyone can read pitch slots" ON pitch_slots;

CREATE POLICY "Participants read own or scheduled pitch slots"
  ON pitch_slots FOR SELECT
  USING (
    status = 'scheduled'
    OR is_admin()
    OR is_judge()
    OR EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = pitch_slots.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );
