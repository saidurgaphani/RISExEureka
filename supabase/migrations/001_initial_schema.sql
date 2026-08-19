-- =============================================================================
-- RISExEureka! Initial Database Schema
-- Migration 001: Core tables per PRD §47-49
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -------------------------------------------------------------------------
-- Events: Centralized event configuration (PRD §59)
-- -------------------------------------------------------------------------
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL DEFAULT 'RISExEureka!',
  registration_start TIMESTAMPTZ,
  registration_deadline TIMESTAMPTZ NOT NULL DEFAULT '2026-08-20T23:59:59+05:30',
  max_team_size INTEGER NOT NULL DEFAULT 3,
  required_nec_id TEXT NOT NULL DEFAULT 'NEC2685106',
  pitch_date DATE,
  venue TEXT,
  pitch_duration_minutes INTEGER NOT NULL DEFAULT 2,
  qa_duration_minutes INTEGER NOT NULL DEFAULT 3,
  min_shortlist_target INTEGER DEFAULT 20,
  contact_email TEXT,
  contact_phone TEXT,
  results_published BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Users: Extended profile linked to Supabase Auth
-- -------------------------------------------------------------------------
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin', 'judge')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Teams: Core team registration (PRD §48)
-- -------------------------------------------------------------------------
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_id TEXT UNIQUE, -- RISE-EUR-XXXX format
  event_id UUID NOT NULL REFERENCES events(id),
  team_name TEXT NOT NULL,
  team_size INTEGER NOT NULL CHECK (team_size >= 1 AND team_size <= 3),
  participant_type TEXT NOT NULL CHECK (participant_type IN ('student_startup', 'existing_startup', 'other')),
  participant_type_other TEXT, -- when participant_type = 'other'
  startup_stage TEXT NOT NULL CHECK (startup_stage IN ('idea', 'prototype', 'mvp', 'early_revenue', 'growth')),
  startup_domain TEXT NOT NULL CHECK (startup_domain IN ('ai_ml', 'fintech', 'healthtech', 'edtech', 'agritech', 'sustainability', 'ecommerce', 'saas', 'social_impact', 'other')),
  startup_domain_other TEXT, -- when startup_domain = 'other'
  leader_user_id UUID NOT NULL REFERENCES users(id),
  application_status TEXT NOT NULL DEFAULT 'draft' CHECK (application_status IN (
    'draft', 'submitted', 'verification_pending', 'verified',
    'eligible', 'ineligible', 'under_review', 'shortlisted',
    'not_shortlisted', 'pitch_completed', 'finalist', 'winner'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,

  CONSTRAINT fk_leader UNIQUE (leader_user_id, event_id)
);

-- -------------------------------------------------------------------------
-- Team Members: Including leader as member 1 (PRD §11)
-- -------------------------------------------------------------------------
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  member_number INTEGER NOT NULL CHECK (member_number >= 1 AND member_number <= 3),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  college TEXT, -- only required for leader (member 1)
  is_student BOOLEAN,
  year_of_study TEXT,
  city TEXT,
  linkedin TEXT,
  is_leader BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_member_per_team UNIQUE (team_id, member_number),
  CONSTRAINT unique_email_per_team UNIQUE (team_id, email)
);

-- -------------------------------------------------------------------------
-- Startup Profiles: Startup application details (PRD §12-14)
-- -------------------------------------------------------------------------
CREATE TABLE startup_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE,
  problem_statement TEXT,
  solution TEXT,
  target_customers TEXT,
  usp_innovation TEXT,
  current_traction TEXT, -- optional
  business_model TEXT,
  pitch_deck_url TEXT,
  pitch_deck_file_path TEXT,
  website_url TEXT,
  linkedin_url TEXT,
  instagram_url TEXT,
  demo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Eureka Verifications: Eureka! registration verification (PRD §49)
-- -------------------------------------------------------------------------
CREATE TABLE eureka_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE,
  registration_status TEXT NOT NULL DEFAULT 'will_register' CHECK (registration_status IN ('registered', 'will_register')),
  eureka_team_id TEXT, -- external Eureka! Team ID
  required_nec_id TEXT NOT NULL DEFAULT 'NEC2685106',
  nec_confirmed BOOLEAN DEFAULT FALSE,
  proof_file_path TEXT,
  proof_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'failed')),
  verified_by UUID REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Declarations: Final submission declarations (PRD §22)
-- -------------------------------------------------------------------------
CREATE TABLE declarations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL UNIQUE REFERENCES teams(id) ON DELETE CASCADE,
  info_accurate BOOLEAN NOT NULL DEFAULT FALSE,
  eureka_registration_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  nec_requirement_understood BOOLEAN NOT NULL DEFAULT FALSE,
  declared_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Judges (PRD §38)
-- -------------------------------------------------------------------------
CREATE TABLE judges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  organization TEXT,
  designation TEXT,
  linkedin TEXT,
  bio TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  access_code TEXT UNIQUE, -- for judge login without full account
  event_id UUID NOT NULL REFERENCES events(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Judge Assignments (PRD §39)
-- -------------------------------------------------------------------------
CREATE TABLE judge_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID NOT NULL REFERENCES judges(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_judge_team UNIQUE (judge_id, team_id)
);

-- -------------------------------------------------------------------------
-- Pitch Slots (PRD §36)
-- -------------------------------------------------------------------------
CREATE TABLE pitch_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id),
  team_id UUID REFERENCES teams(id),
  slot_number INTEGER,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  venue TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Scores (PRD §40)
-- -------------------------------------------------------------------------
CREATE TABLE scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID NOT NULL REFERENCES judges(id),
  team_id UUID NOT NULL REFERENCES teams(id),
  problem_need INTEGER CHECK (problem_need >= 0 AND problem_need <= 10),
  innovation_usp INTEGER CHECK (innovation_usp >= 0 AND innovation_usp <= 10),
  solution INTEGER CHECK (solution >= 0 AND solution <= 10),
  market_potential INTEGER CHECK (market_potential >= 0 AND market_potential <= 10),
  business_model INTEGER CHECK (business_model >= 0 AND business_model <= 10),
  feasibility INTEGER CHECK (feasibility >= 0 AND feasibility <= 10),
  pitch_quality INTEGER CHECK (pitch_quality >= 0 AND pitch_quality <= 10),
  qa_score INTEGER CHECK (qa_score >= 0 AND qa_score <= 10),
  total_score INTEGER GENERATED ALWAYS AS (
    COALESCE(problem_need, 0) + COALESCE(innovation_usp, 0) +
    COALESCE(solution, 0) + COALESCE(market_potential, 0) +
    COALESCE(business_model, 0) + COALESCE(feasibility, 0) +
    COALESCE(pitch_quality, 0) + COALESCE(qa_score, 0)
  ) STORED,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_score_per_judge_team UNIQUE (judge_id, team_id)
);

-- -------------------------------------------------------------------------
-- Feedback (PRD §41)
-- -------------------------------------------------------------------------
CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID NOT NULL REFERENCES judges(id),
  team_id UUID NOT NULL REFERENCES teams(id),
  strengths TEXT,
  areas_for_improvement TEXT,
  general_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_feedback_per_judge_team UNIQUE (judge_id, team_id)
);

-- -------------------------------------------------------------------------
-- Announcements (PRD §58)
-- -------------------------------------------------------------------------
CREATE TABLE announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Admin Notes (PRD §33)
-- -------------------------------------------------------------------------
CREATE TABLE admin_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Status History (PRD §33)
-- -------------------------------------------------------------------------
CREATE TABLE status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES users(id),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- Indexes for performance
-- -------------------------------------------------------------------------
CREATE INDEX idx_teams_event_id ON teams(event_id);
CREATE INDEX idx_teams_leader_user_id ON teams(leader_user_id);
CREATE INDEX idx_teams_application_status ON teams(application_status);
CREATE INDEX idx_teams_registration_id ON teams(registration_id);
CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_team_members_email ON team_members(email);
CREATE INDEX idx_startup_profiles_team_id ON startup_profiles(team_id);
CREATE INDEX idx_eureka_verifications_team_id ON eureka_verifications(team_id);
CREATE INDEX idx_eureka_verifications_eureka_team_id ON eureka_verifications(eureka_team_id);
CREATE INDEX idx_scores_team_id ON scores(team_id);
CREATE INDEX idx_scores_judge_id ON scores(judge_id);
CREATE INDEX idx_status_history_team_id ON status_history(team_id);
CREATE INDEX idx_pitch_slots_team_id ON pitch_slots(team_id);
CREATE INDEX idx_judge_assignments_judge_id ON judge_assignments(judge_id);
CREATE INDEX idx_judge_assignments_team_id ON judge_assignments(team_id);

-- -------------------------------------------------------------------------
-- Function: Generate next registration ID
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION generate_registration_id()
RETURNS TEXT AS $$
DECLARE
  next_num INTEGER;
  new_id TEXT;
BEGIN
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(registration_id FROM 'RISE-EUR-(\d+)') AS INTEGER)
  ), 0) + 1
  INTO next_num
  FROM teams
  WHERE registration_id IS NOT NULL;

  new_id := 'RISE-EUR-' || LPAD(next_num::TEXT, 4, '0');
  RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- -------------------------------------------------------------------------
-- Trigger: Auto-update updated_at
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_team_members_updated_at BEFORE UPDATE ON team_members FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_startup_profiles_updated_at BEFORE UPDATE ON startup_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_eureka_verifications_updated_at BEFORE UPDATE ON eureka_verifications FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_judges_updated_at BEFORE UPDATE ON judges FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_pitch_slots_updated_at BEFORE UPDATE ON pitch_slots FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_scores_updated_at BEFORE UPDATE ON scores FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_feedback_updated_at BEFORE UPDATE ON feedback FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- -------------------------------------------------------------------------
-- Trigger: Record status changes in history
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION record_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.application_status IS DISTINCT FROM NEW.application_status THEN
    INSERT INTO status_history (team_id, old_status, new_status)
    VALUES (NEW.id, OLD.application_status, NEW.application_status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER track_team_status_change
  AFTER UPDATE ON teams
  FOR EACH ROW
  EXECUTE FUNCTION record_status_change();
