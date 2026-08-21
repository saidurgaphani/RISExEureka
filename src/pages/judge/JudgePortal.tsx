import React, { useEffect, useState, useCallback } from 'react';
import {
  Star, CheckCircle, FileText,
  ExternalLink, Send
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Textarea } from '../../components/ui/Textarea';
import { supabase } from '../../lib/supabase';
import { logger } from '../../lib/logger';
import { useAuth } from '../../contexts/AuthContext';
import { EVENT_CONFIG } from '../../config/event.config';
import type { Team, StartupProfile, Score, PitchSlot } from '../../lib/database.types';
import './JudgePortal.css';

interface EnrichedJudgeTeam extends Team {
  profile?: StartupProfile;
  pitchSlot?: PitchSlot;
  existingScore?: Score;
}

const CRITERIA = EVENT_CONFIG.RUBRIC;

export const JudgePortal: React.FC = () => {
  const { user, appUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [teams, setTeams] = useState<EnrichedJudgeTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [judgeRecordId, setJudgeRecordId] = useState<string | null>(null);

  // Rubric scores (1 to 10 for each criteria)
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({
    problem_need: 7,
    innovation_usp: 7,
    solution: 7,
    market_potential: 7,
    business_model: 7,
    feasibility: 7,
    pitch_quality: 7,
    qa_score: 7,
  });

  // Feedback
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [generalFeedback, setGeneralFeedback] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const fetchJudgeTeams = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Resolve judge record ID
      const uid = appUser?.id || user?.uid;
      let jId = judgeRecordId;

      if (uid && !jId) {
        const { data: judgeData } = await supabase
          .from('judges')
          .select('id')
          .eq('user_id', uid)
          .maybeSingle();

        if (judgeData?.id) {
          jId = judgeData.id;
          setJudgeRecordId(judgeData.id);
        }
      }

      // 2. Fetch all shortlisted and pitch-ready teams
      const { data: teamList } = await supabase
        .from('teams')
        .select('*')
        .in('application_status', ['shortlisted', 'pitch_completed', 'finalist', 'winner', 'verified']);

      if (!teamList || teamList.length === 0) {
        setTeams([]);
        return;
      }

      const teamIds = teamList.map(t => t.id);

      // Targeted fetching scoped to these team IDs
      const [
        { data: profList },
        { data: slotList },
        { data: scoresList },
      ] = await Promise.all([
        supabase.from('startup_profiles').select('*').in('team_id', teamIds),
        supabase.from('pitch_slots').select('*').in('team_id', teamIds),
        supabase.from('scores').select('*').in('team_id', teamIds),
      ]);

      const profMap = new Map<string, StartupProfile>();
      profList?.forEach(p => {
        const item = p as unknown as StartupProfile;
        if (item && item.team_id) profMap.set(item.team_id, item);
      });

      const slotMap = new Map<string, PitchSlot>();
      slotList?.forEach(s => {
        const item = s as unknown as PitchSlot;
        if (item && item.team_id) slotMap.set(item.team_id, item);
      });

      const scoreMap = new Map<string, Score>();
      scoresList?.forEach(sc => {
        const item = sc as unknown as Score;
        if (item && item.team_id) scoreMap.set(item.team_id, item);
      });

      const enriched: EnrichedJudgeTeam[] = (teamList as unknown as Team[]).map(t => ({
        ...t,
        profile: profMap.get(t.id),
        pitchSlot: slotMap.get(t.id),
        existingScore: scoreMap.get(t.id),
      }));

      setTeams(enriched);
      if (enriched.length > 0 && !selectedTeamId) {
        setSelectedTeamId(enriched[0].id);
      }
    } catch (err) {
      logger.error('Error loading judge portal:', err);
    } finally {
      setLoading(false);
    }
  }, [appUser?.id, user?.uid, judgeRecordId, selectedTeamId]);

  useEffect(() => {
    fetchJudgeTeams();
  }, [fetchJudgeTeams]);

  const currentTeam = teams.find(t => t.id === selectedTeamId);

  const totalScore = Object.values(rubricScores).reduce((a, b) => a + b, 0);

  const handleScoreChange = (key: string, val: number) => {
    setRubricScores(prev => ({ ...prev, [key]: val }));
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !user) return;
    setSubmitting(true);
    setSubmittedSuccess(false);

    try {
      // Execute Atomic Jury Scoring RPC (Identity strictly resolved server-side from session)
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('judge_submit_evaluation', {
        p_team_id: selectedTeamId,
        p_problem_need: rubricScores.problem_need,
        p_innovation_usp: rubricScores.innovation_usp,
        p_solution: rubricScores.solution,
        p_market_potential: rubricScores.market_potential,
        p_business_model: rubricScores.business_model,
        p_feasibility: rubricScores.feasibility,
        p_pitch_quality: rubricScores.pitch_quality,
        p_qa_score: rubricScores.qa_score,
        p_strengths: strengths.trim() || null,
        p_improvements: improvements.trim() || null,
        p_general_feedback: generalFeedback.trim() || null,
      });

      if (rpcErr) throw rpcErr;
      if (rpcRes && (rpcRes as { success?: boolean }).success === false) {
        throw new Error((rpcRes as { error?: string }).error || 'Score submission failed on server.');
      }

      setSubmittedSuccess(true);
      logger.track('judge_score_submitted', { teamId: selectedTeamId, totalScore });
      setTimeout(() => setSubmittedSuccess(false), 3000);
      fetchJudgeTeams();
    } catch (err) {
      logger.error('Error submitting score:', err);
      const msg = err instanceof Error ? err.message : 'Failed to submit evaluation. Please check your connection and try again.';
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="judge-loading">
        <div className="data-table__spinner" style={{ width: '32px', height: '32px' }} />
        <p>Loading Jury Scoring Console...</p>
      </div>
    );
  }

  return (
    <div className="judge-portal-page">
      <div className="container">
        {/* Header */}
        <div className="judge-header">
          <div>
            <div className="judge-header__badge">
              <Star size={14} />
              <span>Official Pitch Evaluation Portal</span>
            </div>
            <h1 className="judge-header__title">Jury Scoring Console</h1>
            <p className="judge-header__subtitle">
              Evaluate startup pitches based on 8 standardized 10-point criteria (80 points total)
            </p>
          </div>
        </div>

        {submittedSuccess && (
          <div className="judge-success-banner animate-fade-in-up">
            <CheckCircle size={20} />
            <span>Evaluation submitted successfully for {currentTeam?.team_name}!</span>
          </div>
        )}

        <div className="judge-layout">
          {/* Left Sidebar: Team List */}
          <div className="judge-sidebar">
            <Card className="judge-teams-card">
              <h2 className="judge-teams-card__title">Pitch Roster ({teams.length})</h2>

              <div className="judge-teams-list">
                {teams.map((t) => {
                  const isSelected = t.id === selectedTeamId;
                  const hasScore = Boolean(t.existingScore);

                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`judge-team-item ${isSelected ? 'judge-team-item--active' : ''}`}
                      onClick={() => setSelectedTeamId(t.id)}
                    >
                      <div className="judge-team-item__top">
                        <span className="judge-team-item__name">{t.team_name}</span>
                        {hasScore && (
                          <Badge variant="success">
                            Scored ({t.existingScore?.total_score} pts)
                          </Badge>
                        )}
                      </div>
                      <div className="judge-team-item__sub">
                        <span>{t.startup_domain?.replace('_', ' ')}</span>
                        <span>•</span>
                        <span>{t.startup_stage}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right Area: Evaluation Console */}
          <div className="judge-main">
            {currentTeam ? (
              <form onSubmit={handleSubmitScore} className="judge-eval-form">
                {/* Team Info Card */}
                <Card className="judge-team-info-card">
                  <div className="judge-team-info-header">
                    <div>
                      <h2 className="judge-team-info-title">{currentTeam.team_name}</h2>
                      <div className="judge-team-info-meta">
                        <span>Domain: <strong>{currentTeam.startup_domain?.replace('_', ' ')}</strong></span>
                        <span>•</span>
                        <span>Stage: <strong>{currentTeam.startup_stage}</strong></span>
                        <span>•</span>
                        <span>Reg ID: <strong>{currentTeam.registration_id || 'N/A'}</strong></span>
                      </div>
                    </div>

                    {currentTeam.profile?.pitch_deck_url && (
                      <a
                        href={currentTeam.profile.pitch_deck_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="judge-deck-btn"
                      >
                        <FileText size={16} />
                        <span>View Pitch Deck</span>
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>

                  {/* Problem & Solution Quick Read */}
                  <div className="judge-summary-grid">
                    <div className="judge-summary-box">
                      <span className="judge-summary-label">Problem Statement</span>
                      <p className="judge-summary-text">
                        {currentTeam.profile?.problem_statement || 'No description provided.'}
                      </p>
                    </div>
                    <div className="judge-summary-box">
                      <span className="judge-summary-label">Proposed Solution</span>
                      <p className="judge-summary-text">
                        {currentTeam.profile?.solution || 'No description provided.'}
                      </p>
                    </div>
                  </div>
                </Card>

                {/* Rubric Criteria Grid */}
                <Card className="judge-rubric-card">
                  <div className="judge-rubric-header">
                    <h3 className="judge-rubric-title">Scoring Criteria (1 - 10)</h3>
                    <div className="judge-total-pill">
                      <span>Total Score: </span>
                      <strong>{totalScore} / {EVENT_CONFIG.MAX_TOTAL_SCORE}</strong>
                    </div>
                  </div>

                  <div className="judge-criteria-list">
                    {CRITERIA.map((crit) => {
                      const val = rubricScores[crit.key] || 7;

                      return (
                        <div key={crit.key} className="judge-criterion-row">
                          <div className="judge-criterion-info">
                            <span className="judge-criterion-label">{crit.label}</span>
                            <span className="judge-criterion-desc">{crit.desc}</span>
                          </div>

                          <div className="judge-slider-wrap">
                            <input
                              type="range"
                              min="1"
                              max="10"
                              value={val}
                              onChange={(e) => handleScoreChange(crit.key, parseInt(e.target.value))}
                              className="judge-slider"
                            />
                            <span className="judge-slider-val">{val}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Qualitative Feedback */}
                <Card className="judge-feedback-card">
                  <h3 className="judge-feedback-title">Qualitative Feedback for Founders</h3>

                  <div className="judge-feedback-fields">
                    <Textarea
                      label="Key Strengths & Highlights"
                      placeholder="What impressed you the most about the solution or pitch?"
                      value={strengths}
                      onChange={(e) => setStrengths(e.target.value)}
                    />

                    <Textarea
                      label="Areas for Improvement / Pivot Advice"
                      placeholder="What risks, blind spots, or growth bottlenecks should the team address?"
                      value={improvements}
                      onChange={(e) => setImprovements(e.target.value)}
                    />

                    <Textarea
                      label="General Encouragement / Notes"
                      placeholder="Any concluding remarks or contact offers..."
                      value={generalFeedback}
                      onChange={(e) => setGeneralFeedback(e.target.value)}
                    />
                  </div>
                </Card>

                {/* Submit Bar */}
                <div className="judge-submit-bar">
                  <div className="judge-submit-total">
                    <span>Grand Total:</span>
                    <strong>{totalScore} / {EVENT_CONFIG.MAX_TOTAL_SCORE} Points</strong>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={submitting}
                  >
                    <Send size={16} />
                    <span>Submit Official Evaluation</span>
                  </Button>
                </div>
              </form>
            ) : (
              <div className="judge-empty-state">
                <p>No teams available in the pitching queue.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
