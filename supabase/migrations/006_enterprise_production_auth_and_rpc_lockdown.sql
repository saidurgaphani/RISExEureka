-- ============================================================
-- Migration 006: Enterprise Production Auth Lockdown,
-- Strict Schema Qualification & Immutable Audit Trail
-- ============================================================

-- 1. Restrict Direct INSERT on admin_audit_log (Only Triggers/RPCs can insert)
REVOKE ALL ON public.admin_audit_log FROM anon, authenticated, public;
GRANT SELECT ON public.admin_audit_log TO authenticated; -- Admins read via RLS

-- Trigger to prevent any manual UPDATE or DELETE on audit logs
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Security Violation: public.admin_audit_log is immutable and append-only. Modification is forbidden.';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.admin_audit_log;
CREATE TRIGGER trg_prevent_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.admin_audit_log
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();


-- 2. Schema-Qualified State Machine Validator
CREATE OR REPLACE FUNCTION public.is_valid_status_transition(
  p_current_status public.application_status,
  p_new_status public.application_status
)
RETURNS BOOLEAN AS $$
BEGIN
  IF p_current_status = p_new_status THEN
    RETURN TRUE;
  END IF;

  RETURN CASE p_current_status
    WHEN 'draft' THEN p_new_status IN ('submitted')
    WHEN 'submitted' THEN p_new_status IN ('verification_pending', 'verified', 'ineligible', 'under_review', 'shortlisted')
    WHEN 'verification_pending' THEN p_new_status IN ('verified', 'ineligible', 'under_review')
    WHEN 'verified' THEN p_new_status IN ('eligible', 'shortlisted', 'ineligible', 'under_review')
    WHEN 'eligible' THEN p_new_status IN ('shortlisted', 'not_shortlisted', 'ineligible')
    WHEN 'under_review' THEN p_new_status IN ('eligible', 'shortlisted', 'not_shortlisted', 'ineligible')
    WHEN 'shortlisted' THEN p_new_status IN ('pitch_completed', 'finalist', 'winner')
    WHEN 'not_shortlisted' THEN p_new_status IN ('shortlisted') -- appeal
    WHEN 'ineligible' THEN p_new_status IN ('verified', 'under_review') -- correction
    WHEN 'pitch_completed' THEN p_new_status IN ('finalist', 'winner')
    WHEN 'finalist' THEN p_new_status IN ('winner')
    WHEN 'winner' THEN FALSE
    ELSE FALSE
  END CASE;
END;
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public, pg_temp;


-- 3. Schema-Qualified Atomic Operational RPCs

-- 3A. Admin Team Status Update RPC
CREATE OR REPLACE FUNCTION public.admin_update_team_status(
  p_team_id UUID,
  p_new_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_actor UUID;
  v_old_status public.application_status;
  v_target_status public.application_status;
  v_team_record RECORD;
BEGIN
  v_actor := auth.uid();

  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.users WHERE id = v_actor AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access Denied: Only authenticated administrators can change application status.';
  END IF;

  SELECT * INTO v_team_record FROM public.teams WHERE id = p_team_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team record not found.';
  END IF;

  v_old_status := v_team_record.application_status;
  v_target_status := p_new_status::public.application_status;

  IF NOT public.is_valid_status_transition(v_old_status, v_target_status) THEN
    RAISE EXCEPTION 'Invalid State Transition: Cannot transition team from % to %.', v_old_status, v_target_status;
  END IF;

  UPDATE public.teams
  SET application_status = v_target_status
  WHERE id = p_team_id;

  IF p_reason IS NOT NULL AND trim(p_reason) != '' THEN
    INSERT INTO public.admin_notes (team_id, note, created_by, created_at)
    VALUES (p_team_id, format('Status changed from %s to %s. Rationale: %s', v_old_status, v_target_status, p_reason), v_actor, now());
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'team_id', p_team_id,
    'previous_status', v_old_status,
    'new_status', v_target_status
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- 3B. Admin Eureka Verification RPC
CREATE OR REPLACE FUNCTION public.admin_verify_eureka(
  p_team_id UUID,
  p_status TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_actor UUID;
  v_verif_status public.verification_status;
BEGIN
  v_actor := auth.uid();

  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.users WHERE id = v_actor AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access Denied: Only authenticated administrators can verify Eureka credentials.';
  END IF;

  v_verif_status := p_status::public.verification_status;

  UPDATE public.eureka_verifications
  SET
    verification_status = v_verif_status,
    verification_notes = p_notes,
    verified_at = now(),
    verified_by = v_actor
  WHERE team_id = p_team_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Eureka verification record not found for team.';
  END IF;

  IF v_verif_status = 'verified' THEN
    UPDATE public.teams
    SET application_status = 'verified'
    WHERE id = p_team_id AND application_status IN ('submitted', 'verification_pending');
  ELSIF v_verif_status = 'failed' THEN
    UPDATE public.teams
    SET application_status = 'ineligible'
    WHERE id = p_team_id AND application_status IN ('submitted', 'verification_pending');
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'team_id', p_team_id,
    'verification_status', v_verif_status
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- 3C. Jury Evaluation RPC
CREATE OR REPLACE FUNCTION public.judge_submit_evaluation(
  p_team_id UUID,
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
  v_judge_record UUID;
  v_total_score INT;
  v_team_status public.application_status;
BEGIN
  v_actor := auth.uid();

  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Access Denied: Unauthenticated session.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_actor AND role IN ('judge', 'admin')) THEN
    RAISE EXCEPTION 'Access Denied: Only assigned jury members can submit pitch scoring.';
  END IF;

  SELECT id INTO v_judge_record FROM public.judges WHERE user_id = v_actor;
  IF v_judge_record IS NULL THEN
    v_judge_record := v_actor;
  END IF;

  IF p_problem_need < 1 OR p_problem_need > 10 OR
     p_innovation_usp < 1 OR p_innovation_usp > 10 OR
     p_solution < 1 OR p_solution > 10 OR
     p_market_potential < 1 OR p_market_potential > 10 OR
     p_business_model < 1 OR p_business_model > 10 OR
     p_feasibility < 1 OR p_feasibility > 10 OR
     p_pitch_quality < 1 OR p_pitch_quality > 10 OR
     p_qa_score < 1 OR p_qa_score > 10 THEN
    RAISE EXCEPTION 'Validation Error: Every evaluation criterion must be scored between 1 and 10.';
  END IF;

  SELECT application_status INTO v_team_status FROM public.teams WHERE id = p_team_id;
  IF v_team_status NOT IN ('shortlisted', 'pitch_completed', 'finalist', 'winner', 'verified') THEN
    RAISE EXCEPTION 'Validation Error: Team is not currently in an evaluable pitch stage.';
  END IF;

  v_total_score := p_problem_need + p_innovation_usp + p_solution +
                   p_market_potential + p_business_model + p_feasibility +
                   p_pitch_quality + p_qa_score;

  INSERT INTO public.scores (
    team_id, judge_id,
    problem_need, innovation_usp, solution, market_potential,
    business_model, feasibility, pitch_quality, qa_score,
    submitted_at
  ) VALUES (
    p_team_id, v_judge_record,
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

  IF p_strengths IS NOT NULL OR p_improvements IS NOT NULL OR p_general_feedback IS NOT NULL THEN
    INSERT INTO public.feedback (
      team_id, judge_id,
      strengths, areas_for_improvement, general_feedback,
      created_at
    ) VALUES (
      p_team_id, v_judge_record,
      p_strengths, p_improvements, p_general_feedback,
      now()
    )
    ON CONFLICT (judge_id, team_id) DO UPDATE SET
      strengths = EXCLUDED.strengths,
      areas_for_improvement = EXCLUDED.areas_for_improvement,
      general_feedback = EXCLUDED.general_feedback;
  END IF;

  UPDATE public.teams
  SET application_status = 'pitch_completed'
  WHERE id = p_team_id AND application_status = 'shortlisted';

  RETURN jsonb_build_object(
    'success', true,
    'team_id', p_team_id,
    'total_score', v_total_score
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- 4. Storage CRUD Policies with Strict Team Ownership Validation

DROP POLICY IF EXISTS "Team leader can update pitch decks in draft mode" ON storage.objects;
CREATE POLICY "Team leader can update pitch decks in draft mode"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'pitch_decks' AND
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM public.teams
      WHERE id::text = (storage.foldername(name))[1]
        AND leader_user_id = auth.uid()
        AND application_status = 'draft'
    )
  );

DROP POLICY IF EXISTS "Team leader can update eureka proofs in draft mode" ON storage.objects;
CREATE POLICY "Team leader can update eureka proofs in draft mode"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'eureka_proofs' AND
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM public.teams
      WHERE id::text = (storage.foldername(name))[1]
        AND leader_user_id = auth.uid()
        AND application_status = 'draft'
    )
  );

DROP POLICY IF EXISTS "Team leader can delete pitch decks in draft mode" ON storage.objects;
CREATE POLICY "Team leader can delete pitch decks in draft mode"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pitch_decks' AND
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM public.teams
      WHERE id::text = (storage.foldername(name))[1]
        AND leader_user_id = auth.uid()
        AND application_status = 'draft'
    )
  );

DROP POLICY IF EXISTS "Team leader can delete eureka proofs in draft mode" ON storage.objects;
CREATE POLICY "Team leader can delete eureka proofs in draft mode"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'eureka_proofs' AND
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM public.teams
      WHERE id::text = (storage.foldername(name))[1]
        AND leader_user_id = auth.uid()
        AND application_status = 'draft'
    )
  );
