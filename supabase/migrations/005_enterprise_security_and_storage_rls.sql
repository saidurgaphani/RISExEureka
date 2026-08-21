-- ============================================================
-- Migration 005: Enterprise Security, Database Audit Triggers,
-- Storage RLS, and Atomic Operational RPCs
-- ============================================================

-- 1. Strict Role Immutability Trigger
CREATE OR REPLACE FUNCTION prevent_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  -- If role is changing, ensure caller is service_role or admin
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_setting('request.jwt.claim.role', true) != 'service_role' THEN
      -- Check if caller is admin in users table
      IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = auth.uid() AND role = 'admin'
      ) THEN
        RAISE EXCEPTION 'Unauthorized: Role escalation or modification is forbidden.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON users;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION prevent_role_escalation();


-- 2. Database-Triggered Audit Logging
-- Automatically records status, verification, and score changes to admin_audit_log
CREATE OR REPLACE FUNCTION audit_team_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_actor UUID;
BEGIN
  v_actor := auth.uid();

  IF NEW.application_status IS DISTINCT FROM OLD.application_status THEN
    INSERT INTO admin_audit_log (
      actor_id,
      action,
      target_type,
      target_id,
      previous_state,
      new_state,
      created_at
    ) VALUES (
      v_actor,
      'TEAM_STATUS_TRANSITION',
      'teams',
      NEW.id,
      jsonb_build_object('status', OLD.application_status),
      jsonb_build_object('status', NEW.application_status, 'registration_id', NEW.registration_id),
      now()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_audit_team_changes ON teams;
CREATE TRIGGER trg_audit_team_changes
  AFTER UPDATE ON teams
  FOR EACH ROW
  EXECUTE FUNCTION audit_team_changes();


CREATE OR REPLACE FUNCTION audit_eureka_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_actor UUID;
BEGIN
  v_actor := auth.uid();

  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    INSERT INTO admin_audit_log (
      actor_id,
      action,
      target_type,
      target_id,
      previous_state,
      new_state,
      created_at
    ) VALUES (
      v_actor,
      'EUREKA_VERIFICATION_UPDATE',
      'eureka_verifications',
      NEW.team_id,
      jsonb_build_object('status', OLD.verification_status, 'notes', OLD.verification_notes),
      jsonb_build_object('status', NEW.verification_status, 'notes', NEW.verification_notes, 'eureka_team_id', NEW.eureka_team_id),
      now()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_audit_eureka_changes ON eureka_verifications;
CREATE TRIGGER trg_audit_eureka_changes
  AFTER UPDATE ON eureka_verifications
  FOR EACH ROW
  EXECUTE FUNCTION audit_eureka_changes();


-- 3. Atomic Operational RPCs

-- 3A. Admin Status Update RPC
CREATE OR REPLACE FUNCTION admin_update_team_status(
  p_team_id UUID,
  p_new_status TEXT,
  p_reason TEXT DEFAULT NULL,
  p_admin_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_actor UUID;
  v_old_status TEXT;
  v_team_record RECORD;
BEGIN
  v_actor := COALESCE(p_admin_id, auth.uid());

  -- Check admin authorization
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM users WHERE id = v_actor AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only event administrators can change application statuses.';
  END IF;

  SELECT * INTO v_team_record FROM teams WHERE id = p_team_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team record not found.';
  END IF;

  v_old_status := v_team_record.application_status;

  -- Apply update
  UPDATE teams
  SET application_status = p_new_status::application_status
  WHERE id = p_team_id;

  -- Optional admin note
  IF p_reason IS NOT NULL AND trim(p_reason) != '' THEN
    INSERT INTO admin_notes (team_id, note, created_by, created_at)
    VALUES (p_team_id, format('Status updated from %s to %s: %s', v_old_status, p_new_status, p_reason), v_actor, now());
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'team_id', p_team_id,
    'previous_status', v_old_status,
    'new_status', p_new_status
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3B. Admin Eureka Verification RPC
CREATE OR REPLACE FUNCTION admin_verify_eureka(
  p_team_id UUID,
  p_status TEXT,
  p_notes TEXT DEFAULT NULL,
  p_admin_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_actor UUID;
BEGIN
  v_actor := COALESCE(p_admin_id, auth.uid());

  -- Check admin authorization
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM users WHERE id = v_actor AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only event administrators can verify Eureka records.';
  END IF;

  UPDATE eureka_verifications
  SET
    verification_status = p_status::verification_status,
    verification_notes = p_notes,
    verified_at = now(),
    verified_by = v_actor
  WHERE team_id = p_team_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Eureka verification record not found for team.';
  END IF;

  -- Auto-promote team status if verified
  IF p_status = 'verified' THEN
    UPDATE teams
    SET application_status = 'verified'
    WHERE id = p_team_id AND application_status IN ('submitted', 'verification_pending');
  ELSIF p_status = 'failed' THEN
    UPDATE teams
    SET application_status = 'ineligible'
    WHERE id = p_team_id AND application_status IN ('submitted', 'verification_pending');
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'team_id', p_team_id,
    'verification_status', p_status
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3C. Jury Scoring RPC
CREATE OR REPLACE FUNCTION judge_submit_evaluation(
  p_team_id UUID,
  p_judge_id UUID,
  p_problem_need INT,
  p_innovation_usp INT,
  p_solution INT,
  p_market_potential INT,
  p_business_model INT,
  p_feasibility INT,
  p_pitch_quality INT,
  p_qa_score INT,
  p_strengths TEXT DEFAULT NULL,
  p_improvements TEXT DEFAULT NULL,
  p_general_feedback TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_actor UUID;
  v_total_score INT;
  v_team_status TEXT;
BEGIN
  v_actor := COALESCE(p_judge_id, auth.uid());

  -- Check judge authorization
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM users WHERE id = v_actor AND role IN ('judge', 'admin')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only assigned jury members can submit pitch evaluations.';
  END IF;

  -- Validate range (1 to 10 for each criterion)
  IF p_problem_need < 1 OR p_problem_need > 10 OR
     p_innovation_usp < 1 OR p_innovation_usp > 10 OR
     p_solution < 1 OR p_solution > 10 OR
     p_market_potential < 1 OR p_market_potential > 10 OR
     p_business_model < 1 OR p_business_model > 10 OR
     p_feasibility < 1 OR p_feasibility > 10 OR
     p_pitch_quality < 1 OR p_pitch_quality > 10 OR
     p_qa_score < 1 OR p_qa_score > 10 THEN
    RAISE EXCEPTION 'Invalid scores: Each criterion score must be between 1 and 10.';
  END IF;

  -- Check team status
  SELECT application_status INTO v_team_status FROM teams WHERE id = p_team_id;
  IF v_team_status NOT IN ('shortlisted', 'pitch_completed', 'finalist', 'winner', 'verified') THEN
    RAISE EXCEPTION 'Team is not currently in an evaluable pitch stage.';
  END IF;

  v_total_score := p_problem_need + p_innovation_usp + p_solution +
                   p_market_potential + p_business_model + p_feasibility +
                   p_pitch_quality + p_qa_score;

  -- Upsert score
  INSERT INTO scores (
    team_id, judge_id,
    problem_need, innovation_usp, solution, market_potential,
    business_model, feasibility, pitch_quality, qa_score,
    submitted_at
  ) VALUES (
    p_team_id, v_actor,
    p_problem_need, p_innovation_usp, p_solution, p_market_potential,
    p_business_model, p_feasibility, p_pitch_quality, p_qa_score,
    now()
  )
  ON CONFLICT (judge_id, team_id) DO UPDATE SET
    problem_need = EXCLUDED.problem_need,
    innovation_usp = EXCLUDED.innovation_usp,
    solution = EXCLUDED.solution,
    market_potential = EXCLUDED.market_potential,
    business_model = EXCLUDED.business_model,
    feasibility = EXCLUDED.feasibility,
    pitch_quality = EXCLUDED.pitch_quality,
    qa_score = EXCLUDED.qa_score,
    submitted_at = now();

  -- Upsert qualitative feedback
  IF p_strengths IS NOT NULL OR p_improvements IS NOT NULL OR p_general_feedback IS NOT NULL THEN
    INSERT INTO feedback (
      team_id, judge_id,
      strengths, areas_for_improvement, general_feedback,
      created_at
    ) VALUES (
      p_team_id, v_actor,
      p_strengths, p_improvements, p_general_feedback,
      now()
    )
    ON CONFLICT (judge_id, team_id) DO UPDATE SET
      strengths = EXCLUDED.strengths,
      areas_for_improvement = EXCLUDED.areas_for_improvement,
      general_feedback = EXCLUDED.general_feedback;
  END IF;

  -- Update team status to pitch_completed if currently shortlisted
  UPDATE teams
  SET application_status = 'pitch_completed'
  WHERE id = p_team_id AND application_status = 'shortlisted';

  -- Audit log scoring
  INSERT INTO admin_audit_log (
    actor_id, action, target_type, target_id,
    new_state, created_at
  ) VALUES (
    v_actor, 'SUBMIT_JURY_SCORE', 'scores', p_team_id,
    jsonb_build_object('total_score', v_total_score, 'team_id', p_team_id),
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'team_id', p_team_id,
    'total_score', v_total_score
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 4. Storage Buckets & Strict Storage RLS

-- Create buckets if they don't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('pitch_decks', 'pitch_decks', false, 26214400, ARRAY['application/pdf']),
  ('eureka_proofs', 'eureka_proofs', false, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage Policy: Team Leader can upload files only into their own folder ({team_id}/*)
DROP POLICY IF EXISTS "Team members can upload pitch decks to own team folder" ON storage.objects;
CREATE POLICY "Team members can upload pitch decks to own team folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pitch_decks' AND
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM teams
      WHERE id::text = (storage.foldername(name))[1]
        AND leader_user_id = auth.uid()
        AND application_status = 'draft'
    )
  );

DROP POLICY IF EXISTS "Team members can upload eureka proofs to own team folder" ON storage.objects;
CREATE POLICY "Team members can upload eureka proofs to own team folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'eureka_proofs' AND
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM teams
      WHERE id::text = (storage.foldername(name))[1]
        AND leader_user_id = auth.uid()
        AND application_status = 'draft'
    )
  );

-- Storage Policy: Read files (Owner, Admin, or Shortlisted Judge)
DROP POLICY IF EXISTS "Authorized users can read pitch decks" ON storage.objects;
CREATE POLICY "Authorized users can read pitch decks"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'pitch_decks' AND (
      -- Admins
      EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') OR
      -- Judges (for shortlisted teams)
      EXISTS (
        SELECT 1 FROM users u
        JOIN teams t ON t.id::text = (storage.foldername(name))[1]
        WHERE u.id = auth.uid() AND u.role = 'judge' AND t.application_status IN ('shortlisted', 'pitch_completed', 'finalist', 'winner')
      ) OR
      -- Team owner
      EXISTS (
        SELECT 1 FROM teams t
        WHERE t.id::text = (storage.foldername(name))[1] AND t.leader_user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Authorized users can read eureka proofs" ON storage.objects;
CREATE POLICY "Authorized users can read eureka proofs"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'eureka_proofs' AND (
      -- Admins
      EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') OR
      -- Team owner
      EXISTS (
        SELECT 1 FROM teams t
        WHERE t.id::text = (storage.foldername(name))[1] AND t.leader_user_id = auth.uid()
      )
    )
  );
