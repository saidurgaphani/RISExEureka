import React, { useEffect, useState } from 'react';
import {
  Star, CheckCircle, FileText,
  ExternalLink, Send
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Textarea } from '../../components/ui/Textarea';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Team, StartupProfile, Score, PitchSlot } from '../../lib/database.types';
import './JudgePortal.css';

interface EnrichedJudgeTeam extends Team {
  profile?: StartupProfile;
  pitchSlot?: PitchSlot;
  existingScore?: Score;
}

const CRITERIA = [
  { key: 'problem_need', label: '1. Problem & Market Need', desc: 'Clarity and severity of problem faced by target customers' },
  { key: 'innovation_usp', label: '2. Innovation & USP', desc: 'Distinctiveness, defensibility, and technological novelty' },
  { key: 'solution', label: '3. Solution & Product Execution', desc: 'Efficacy, completeness of prototype/MVP, UX feasibility' },
  { key: 'market_potential', label: '4. Market Opportunity & Size', desc: 'TAM/SAM/SOM growth potential and target customer reach' },
  { key: 'business_model', label: '5. Business Model & Monetization', desc: 'Revenue streams, pricing strategy, customer acquisition' },
  { key: 'feasibility', label: '6. Feasibility & Scalability', desc: 'Operational execution capability and unit economics' },
  { key: 'pitch_quality', label: '7. Pitch Quality (2-Min)', desc: 'Storytelling, slide design, pacing, clarity, time management' },
  { key: 'qa_score', label: '8. Q&A Defense (3-Min)', desc: 'Jury question handling, depth of industry knowledge, composure' },
] as const;

export const JudgePortal: React.FC = () => {
  const { user, appUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [teams, setTeams] = useState<EnrichedJudgeTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  const currentJudgeId = appUser?.id || user?.uid;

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

  const fetchJudgeTeams = async () => {
    setLoading(true);
    try {
      // Fetch all shortlisted teams
      const { data: teamList } = await supabase
        .from('teams')
        .select('*')
        .in('application_status', ['shortlisted', 'pitch_completed', 'finalist', 'winner', 'verified']);

      if (!teamList) {
        setTeams([]);
        return;
      }

      const { data: profList } = await supabase.from('startup_profiles').select('*');
      const { data: slotList } = await supabase.from('pitch_slots').select('*');
      const { data: scoresList } = await supabase.from('scores').select('*');

      const profMap = new Map<string, StartupProfile>();
      profList?.forEach(p => {
        const item = p as unknown as StartupProfile;
        if (item && item.team_id) {
          profMap.set(item.team_id, item);
        }
      });

      const slotMap = new Map<string, PitchSlot>();
      slotList?.forEach(s => {
        const item = s as unknown as PitchSlot;
        if (item && item.team_id) {
          slotMap.set(item.team_id, item);
        }
      });

      const scoreMap = new Map<string, Score>();
      scoresList?.forEach(sc => {
        const item = sc as unknown as Score;
        if (item && item.team_id) {
          scoreMap.set(item.team_id, item);
        }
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
      console.error('Error loading judge portal:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJudgeTeams();
  }, []);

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
      // 1. Save / Upsert score
      const { error: scoreErr } = await supabase
        .from('scores')
        .upsert({
          team_id: selectedTeamId,
          judge_id: currentJudgeId,
          problem_need: rubricScores.problem_need,
          innovation_usp: rubricScores.innovation_usp,
          solution: rubricScores.solution,
          market_potential: rubricScores.market_potential,
          business_model: rubricScores.business_model,
          feasibility: rubricScores.feasibility,
          pitch_quality: rubricScores.pitch_quality,
          qa_score: rubricScores.qa_score,
          total_score: totalScore,
          submitted_at: new Date().toISOString(),
        }, { onConflict: 'judge_id,team_id' });

      if (scoreErr) throw scoreErr;

      // 2. Save Feedback
      if (strengths.trim() || improvements.trim() || generalFeedback.trim()) {
        await supabase.from('feedback').insert({
          team_id: selectedTeamId,
          judge_id: currentJudgeId,
          strengths: strengths.trim() || null,
          areas_for_improvement: improvements.trim() || null,
          general_feedback: generalFeedback.trim() || null,
        });
      }

      // 3. Mark pitch completed
      await supabase
        .from('teams')
        .update({ application_status: 'pitch_completed' })
        .eq('id', selectedTeamId);

      setSubmittedSuccess(true);
      setTimeout(() => setSubmittedSuccess(false), 3000);
      fetchJudgeTeams();
    } catch (err) {
      console.error('Error submitting score:', err);
      alert('Failed to submit evaluation.');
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
            <span className="judge-badge">Official Jury Evaluation</span>
            <h1 className="judge-title">RISExEureka! Pitch Scoring Portal</h1>
            <p className="judge-subtitle">
              Evaluate campus finalists: 2-minute pitch + 3-minute jury Q&A. 80-point evaluation rubric.
            </p>
          </div>
          <div className="judge-live-timer-box">
            <span className="timer-label">Format Constraint</span>
            <span className="timer-val">2m Pitch • 3m Q&A</span>
          </div>
        </div>

        <div className="judge-layout-grid">
          {/* Left Column: Team Selection Queue */}
          <div className="judge-queue-col">
            <Card variant="feature" className="judge-queue-card">
              <h2 className="judge-queue-title">Pitch Queue ({teams.length})</h2>
              <div className="judge-teams-list">
                {teams.length === 0 ? (
                  <p className="no-teams-text">No shortlisted teams available.</p>
                ) : (
                  teams.map(t => {
                    const isSelected = t.id === selectedTeamId;
                    const hasScored = !!t.existingScore || t.application_status === 'pitch_completed';

                    return (
                      <div
                        key={t.id}
                        className={`judge-team-card ${isSelected ? 'judge-team-card--selected' : ''}`}
                        onClick={() => setSelectedTeamId(t.id)}
                      >
                        <div className="judge-team-card__top">
                          <span className="judge-team-reg">{t.registration_id || 'SHORTLIST'}</span>
                          {hasScored && <Badge variant="success">Scored</Badge>}
                        </div>
                        <h3 className="judge-team-name">{t.team_name}</h3>
                        <p className="judge-team-meta">
                          {t.startup_stage.toUpperCase()} • {t.startup_domain.replace('_', ' ')}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>

          {/* Right Column: Scoring Form & Pitch Profile */}
          <div className="judge-eval-col">
            {currentTeam ? (
              <form onSubmit={handleSubmitScore} className="judge-eval-form">
                {/* Team Pitch Summary Card */}
                <Card variant="feature" className="judge-profile-card">
                  <div className="judge-profile-header">
                    <div>
                      <span className="profile-reg-code">{currentTeam.registration_id}</span>
                      <h2 className="profile-team-title">{currentTeam.team_name}</h2>
                    </div>
                    {currentTeam.profile?.pitch_deck_url && (
                      <a
                        href={currentTeam.profile.pitch_deck_url}
                        target="_blank"
                        rel="noreferrer"
                        className="pitch-deck-btn"
                      >
                        <FileText size={16} /> Open Pitch Deck <ExternalLink size={14} />
                      </a>
                    )}
                  </div>

                  <div className="judge-profile-blocks">
                    <div className="profile-brief-block">
                      <strong>Problem:</strong>
                      <p>{currentTeam.profile?.problem_statement || '—'}</p>
                    </div>
                    <div className="profile-brief-block">
                      <strong>Solution:</strong>
                      <p>{currentTeam.profile?.solution || '—'}</p>
                    </div>
                    <div className="profile-brief-block">
                      <strong>USP / Innovation:</strong>
                      <p>{currentTeam.profile?.usp_innovation || '—'}</p>
                    </div>
                  </div>
                </Card>

                {/* Score Rubrics (1-10 per criteria) */}
                <Card variant="feature" className="judge-rubric-card">
                  <div className="rubric-header-row">
                    <h2 className="rubric-section-title">Evaluation Rubric (80 Points Max)</h2>
                    <div className="total-score-badge">
                      <Star size={16} />
                      <span>Total: <strong>{totalScore}</strong> / 80</span>
                    </div>
                  </div>

                  <div className="rubric-criteria-list">
                    {CRITERIA.map(c => {
                      const val = rubricScores[c.key] || 7;
                      return (
                        <div key={c.key} className="criteria-item">
                          <div className="criteria-info">
                            <h3 className="criteria-label">{c.label}</h3>
                            <p className="criteria-desc">{c.desc}</p>
                          </div>
                          <div className="criteria-score-selector">
                            <div className="score-number-pills">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                                <button
                                  type="button"
                                  key={n}
                                  className={`score-pill ${val === n ? 'score-pill--active' : ''}`}
                                  onClick={() => handleScoreChange(c.key, n)}
                                >
                                  {n}
                                </button>
                              ))}
                            </div>
                            <span className="current-crit-score">{val} / 10</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Qualitative Feedback */}
                <Card variant="feature" className="judge-feedback-card">
                  <h2 className="rubric-section-title">Qualitative Feedback for Founders</h2>
                  <div className="feedback-inputs-stack">
                    <Textarea
                      label="Key Strengths & High Points"
                      placeholder="What impressed you most about the team or startup?"
                      value={strengths}
                      onChange={(e) => setStrengths(e.target.value)}
                      rows={3}
                    />
                    <Textarea
                      label="Areas for Improvement & Recommendations"
                      placeholder="Constructive feedback to help founders refine their strategy..."
                      value={improvements}
                      onChange={(e) => setImprovements(e.target.value)}
                      rows={3}
                    />
                    <Textarea
                      label="General Comments"
                      placeholder="Additional notes or closing remarks..."
                      value={generalFeedback}
                      onChange={(e) => setGeneralFeedback(e.target.value)}
                      rows={2}
                    />
                  </div>
                </Card>

                {submittedSuccess && (
                  <div className="judge-success-alert animate-fade-in-up">
                    <CheckCircle size={18} /> Evaluation & Feedback recorded successfully!
                  </div>
                )}

                {/* Submit Row */}
                <div className="judge-submit-row">
                  <Button
                    type="submit"
                    variant="buy-cta"
                    loading={submitting}
                    icon={<Send size={16} />}
                  >
                    Submit Jury Evaluation ({totalScore}/80)
                  </Button>
                </div>
              </form>
            ) : (
              <div className="no-team-selected">
                Select a team from the queue to start scoring.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
