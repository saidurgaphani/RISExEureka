-- =============================================================================
-- RISExEureka! Row Level Security Policies
-- Migration 002: RLS for all tables per PRD §54
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE startup_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE eureka_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE declarations ENABLE ROW LEVEL SECURITY;
ALTER TABLE judges ENABLE ROW LEVEL SECURITY;
ALTER TABLE judge_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE pitch_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------------------
-- Helper: Check if current user is an admin
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------------------------
-- Helper: Check if current user is a judge
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_judge()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid() AND role = 'judge'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =========================================================================
-- USERS
-- =========================================================================
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can read all users"
  ON users FOR SELECT
  USING (is_admin());

-- =========================================================================
-- EVENTS
-- =========================================================================
CREATE POLICY "Anyone can read active events"
  ON events FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage events"
  ON events FOR ALL
  USING (is_admin());

-- =========================================================================
-- TEAMS
-- =========================================================================
CREATE POLICY "Participants can read own team"
  ON teams FOR SELECT
  USING (leader_user_id = auth.uid());

CREATE POLICY "Participants can insert own team"
  ON teams FOR INSERT
  WITH CHECK (leader_user_id = auth.uid());

CREATE POLICY "Participants can update own team"
  ON teams FOR UPDATE
  USING (leader_user_id = auth.uid());

CREATE POLICY "Admins can manage all teams"
  ON teams FOR ALL
  USING (is_admin());

CREATE POLICY "Judges can read assigned teams"
  ON teams FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM judge_assignments ja
      JOIN judges j ON ja.judge_id = j.id
      WHERE ja.team_id = teams.id
      AND j.user_id = auth.uid()
    )
  );

-- =========================================================================
-- TEAM MEMBERS
-- =========================================================================
CREATE POLICY "Participants can read own team members"
  ON team_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = team_members.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can insert own team members"
  ON team_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = team_members.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can update own team members"
  ON team_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = team_members.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Participants can delete own team members"
  ON team_members FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = team_members.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all team members"
  ON team_members FOR ALL
  USING (is_admin());

-- =========================================================================
-- STARTUP PROFILES
-- =========================================================================
CREATE POLICY "Participants can manage own startup profile"
  ON startup_profiles FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = startup_profiles.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all startup profiles"
  ON startup_profiles FOR ALL
  USING (is_admin());

CREATE POLICY "Judges can read assigned startup profiles"
  ON startup_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM judge_assignments ja
      JOIN judges j ON ja.judge_id = j.id
      WHERE ja.team_id = startup_profiles.team_id
      AND j.user_id = auth.uid()
    )
  );

-- =========================================================================
-- EUREKA VERIFICATIONS
-- =========================================================================
CREATE POLICY "Participants can manage own verification"
  ON eureka_verifications FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = eureka_verifications.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all verifications"
  ON eureka_verifications FOR ALL
  USING (is_admin());

-- =========================================================================
-- DECLARATIONS
-- =========================================================================
CREATE POLICY "Participants can manage own declarations"
  ON declarations FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = declarations.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all declarations"
  ON declarations FOR SELECT
  USING (is_admin());

-- =========================================================================
-- JUDGES
-- =========================================================================
CREATE POLICY "Admins can manage judges"
  ON judges FOR ALL
  USING (is_admin());

CREATE POLICY "Judges can read own profile"
  ON judges FOR SELECT
  USING (user_id = auth.uid());

-- =========================================================================
-- JUDGE ASSIGNMENTS
-- =========================================================================
CREATE POLICY "Admins can manage assignments"
  ON judge_assignments FOR ALL
  USING (is_admin());

CREATE POLICY "Judges can read own assignments"
  ON judge_assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM judges
      WHERE judges.id = judge_assignments.judge_id
      AND judges.user_id = auth.uid()
    )
  );

-- =========================================================================
-- PITCH SLOTS
-- =========================================================================
CREATE POLICY "Anyone can read pitch slots"
  ON pitch_slots FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage pitch slots"
  ON pitch_slots FOR ALL
  USING (is_admin());

-- =========================================================================
-- SCORES
-- =========================================================================
CREATE POLICY "Judges can manage own scores"
  ON scores FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM judges
      WHERE judges.id = scores.judge_id
      AND judges.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all scores"
  ON scores FOR SELECT
  USING (is_admin());

-- =========================================================================
-- FEEDBACK
-- =========================================================================
CREATE POLICY "Judges can manage own feedback"
  ON feedback FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM judges
      WHERE judges.id = feedback.judge_id
      AND judges.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all feedback"
  ON feedback FOR SELECT
  USING (is_admin());

-- =========================================================================
-- ANNOUNCEMENTS
-- =========================================================================
CREATE POLICY "Anyone can read published announcements"
  ON announcements FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins can manage announcements"
  ON announcements FOR ALL
  USING (is_admin());

-- =========================================================================
-- ADMIN NOTES
-- =========================================================================
CREATE POLICY "Admins can manage admin notes"
  ON admin_notes FOR ALL
  USING (is_admin());

-- =========================================================================
-- STATUS HISTORY
-- =========================================================================
CREATE POLICY "Participants can read own status history"
  ON status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teams
      WHERE teams.id = status_history.team_id
      AND teams.leader_user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all status history"
  ON status_history FOR SELECT
  USING (is_admin());

-- Auto-insert for status history handled by trigger (no manual INSERT policy needed for participants)
CREATE POLICY "System can insert status history"
  ON status_history FOR INSERT
  WITH CHECK (true);

-- =========================================================================
-- Storage Policies (for registration proof and pitch deck files)
-- =========================================================================
-- Note: Run these after creating the storage buckets in Supabase dashboard:
--   1. 'registration-proofs' (private)
--   2. 'pitch-decks' (private)

-- INSERT INTO storage.buckets (id, name, public) VALUES ('registration-proofs', 'registration-proofs', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('pitch-decks', 'pitch-decks', false);
