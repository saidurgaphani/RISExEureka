import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, CheckCircle2, Calendar, AlertTriangle,
  FileText, ExternalLink, ShieldCheck, Megaphone,
  Edit2, Star, ArrowRight
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type {
  Team, TeamMember, StartupProfile, EurekaVerification,
  PitchSlot, Announcement, Feedback
} from '../../lib/database.types';
import { AuthLoadingSkeleton } from '../../components/AuthLoadingSkeleton';
import './Dashboard.css';

export const Dashboard: React.FC = () => {
  const { user, appUser } = useAuth();
  const navigate = useNavigate();

  // Role guard: redirect admin/judge to their dedicated portal
  useEffect(() => {
    if (appUser?.role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (appUser?.role === 'judge') {
      navigate('/judge', { replace: true });
    }
  }, [appUser, navigate]);

  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [profile, setProfile] = useState<StartupProfile | null>(null);
  const [eureka, setEureka] = useState<EurekaVerification | null>(null);
  const [pitchSlot, setPitchSlot] = useState<PitchSlot | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);

  // Eureka update modal
  const [isEurekaModalOpen, setIsEurekaModalOpen] = useState(false);
  const [updateEurekaId, setUpdateEurekaId] = useState('');
  const [updateProofUrl, setUpdateProofUrl] = useState('');
  const [updatingEureka, setUpdatingEureka] = useState(false);
  const [eurekaUpdateSuccess, setEurekaUpdateSuccess] = useState(false);

  const fetchDashboardData = async () => {
    let uid = appUser?.id;
    if (!uid && user?.email) {
      const cleanEmail = user.email.trim().toLowerCase();
      const { data } = await supabase.from('users').select('id').eq('email', cleanEmail).maybeSingle();
      if (data?.id) uid = data.id;
    }

    if (!uid) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      // 1. Fetch team
      const { data: teamData } = await supabase
        .from('teams')
        .select('*')
        .eq('leader_user_id', uid)
        .maybeSingle();

      if (teamData) {
        const t = teamData as unknown as Team;
        setTeam(t);

        // 2. Fetch members
        const { data: membersData } = await supabase
          .from('team_members')
          .select('*')
          .eq('team_id', t.id)
          .order('member_number');
        if (membersData) setMembers(membersData as unknown as TeamMember[]);

        // 3. Fetch profile
        const { data: profileData } = await supabase
          .from('startup_profiles')
          .select('*')
          .eq('team_id', t.id)
          .single();
        if (profileData) setProfile(profileData as unknown as StartupProfile);

        // 4. Fetch Eureka verification
        const { data: eurekaData } = await supabase
          .from('eureka_verifications')
          .select('*')
          .eq('team_id', t.id)
          .single();
        if (eurekaData) {
          const e = eurekaData as unknown as EurekaVerification;
          setEureka(e);
          setUpdateEurekaId(e.eureka_team_id || '');
          setUpdateProofUrl(e.proof_url || '');
        }

        // 5. Fetch Pitch Slot
        const { data: slotData } = await supabase
          .from('pitch_slots')
          .select('*')
          .eq('team_id', t.id)
          .single();
        if (slotData) setPitchSlot(slotData as unknown as PitchSlot);

        // 6. Fetch Feedback
        const { data: fbData } = await supabase
          .from('feedback')
          .select('*')
          .eq('team_id', t.id);
        if (fbData) setFeedback(fbData as unknown as Feedback[]);

        // 7. Fetch Announcements
        const { data: annData } = await supabase
          .from('announcements')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        if (annData) setAnnouncements(annData as unknown as Announcement[]);
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const handleUpdateEureka = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team || !eureka) return;
    setUpdatingEureka(true);

    try {
      const { error } = await supabase
        .from('eureka_verifications')
        .update({
          eureka_team_id: updateEurekaId.trim() || null,
          proof_url: updateProofUrl.trim() || null,
          registration_status: 'registered',
        })
        .eq('team_id', team.id);

      if (error) throw error;

      setEureka(prev => prev ? {
        ...prev,
        eureka_team_id: updateEurekaId.trim() || null,
        proof_url: updateProofUrl.trim() || null,
        registration_status: 'registered',
      } : null);

      setEurekaUpdateSuccess(true);
      setTimeout(() => {
        setIsEurekaModalOpen(false);
        setEurekaUpdateSuccess(false);
      }, 1500);
    } catch (err) {
      console.error('Failed to update Eureka info:', err);
    } finally {
      setUpdatingEureka(false);
    }
  };

  if (loading || appUser?.role === 'admin' || appUser?.role === 'judge') {
    return <AuthLoadingSkeleton />;
  }

  // If no team application started yet
  if (!team) {
    return (
      <div className="dashboard-empty-state">
        <div className="container">
          <Card variant="feature" className="empty-card">
            <h1 className="empty-card__title">Welcome to RISExEureka!</h1>
            <p className="empty-card__desc">
              You have not created a team application yet. Start your registration now to pitch at the Eureka! campus competition.
            </p>
            <Button
              variant="primary"
              onClick={() => navigate('/register')}
              icon={<ArrowRight size={16} />}
            >
              Start Team Registration
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const isDraft = team.application_status === 'draft';

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* Top Header */}
        <div className="dash-header">
          <div className="dash-header__left">
            <div className="dash-header__meta">
              <span className="dash-header__reg-id">
                {team.registration_id || 'DRAFT APPLICATION'}
              </span>
              <StatusBadge status={team.application_status} />
            </div>
            <h1 className="dash-header__title">{team.team_name}</h1>
            <p className="dash-header__subtitle">
              {team.startup_stage.toUpperCase()} • {team.startup_domain.replace('_', ' ').toUpperCase()} • {team.team_size} Member(s)
            </p>
          </div>

          <div className="dash-header__actions">
            {isDraft ? (
              <Button
                variant="primary"
                onClick={() => navigate('/register')}
                icon={<Edit2 size={16} />}
              >
                Continue Application
              </Button>
            ) : (
              <Button
                variant="ghost"
                onClick={() => window.print()}
              >
                Print Summary
              </Button>
            )}
          </div>
        </div>

        {/* Action Callout if Eureka Registration Pending */}
        {eureka?.registration_status !== 'registered' && !isDraft && (
          <div className="eureka-alert-banner">
            <div className="eureka-alert-banner__content">
              <AlertTriangle size={20} className="eureka-alert-icon" />
              <div>
                <h4>Eureka! Registration Update Required</h4>
                <p>
                  You indicated that you would register on Eureka! before the deadline. Once completed with code <strong>NEC2685106</strong>, submit your Eureka! Team ID here to complete verification.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={() => setIsEurekaModalOpen(true)}
              className="eureka-update-btn"
            >
              Update Eureka! ID
            </Button>
          </div>
        )}

        {/* Dashboard Grid */}
        <div className="dash-grid">
          {/* Column 1: Main Status & Pitch Details */}
          <div className="dash-col dash-col--main">
            {/* Pitch Slot Card */}
            {pitchSlot && (
              <Card variant="feature" className="pitch-slot-card">
                <div className="pitch-slot-card__header">
                  <Calendar size={20} className="text-primary" />
                  <h2>Pitching Schedule</h2>
                  <Badge variant={pitchSlot.status === 'completed' ? 'success' : 'attention'}>
                    {pitchSlot.status.toUpperCase()}
                  </Badge>
                </div>
                <div className="pitch-slot-grid">
                  <div className="slot-stat">
                    <span className="slot-stat__label">Slot Time</span>
                    <span className="slot-stat__val">
                      {pitchSlot.start_time
                        ? new Date(pitchSlot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : 'To be assigned'}
                    </span>
                  </div>
                  <div className="slot-stat">
                    <span className="slot-stat__label">Pitch Duration</span>
                    <span className="slot-stat__val">2 min pitch + 3 min Q&A</span>
                  </div>
                  <div className="slot-stat">
                    <span className="slot-stat__label">Venue / Room</span>
                    <span className="slot-stat__val">{pitchSlot.venue || 'Campus Auditorium'}</span>
                  </div>
                </div>
              </Card>
            )}

            {/* Application Progress Roadmap */}
            <Card variant="default" className="status-timeline-card">
              <h2 className="dash-section-title">Application Status Roadmap</h2>
              <div className="status-steps">
                {[
                  { key: 'submitted', label: 'Application Submitted', done: team.application_status !== 'draft' },
                  { key: 'verified', label: 'Eureka! Verified (NEC2685106)', done: eureka?.verification_status === 'verified' || ['verified', 'eligible', 'shortlisted', 'pitch_completed'].includes(team.application_status) },
                  { key: 'shortlisted', label: 'Shortlisted for Campus Pitch', done: ['shortlisted', 'pitch_completed', 'finalist', 'winner'].includes(team.application_status) },
                  { key: 'pitch_completed', label: 'Pitch Completed & Evaluated', done: ['pitch_completed', 'finalist', 'winner'].includes(team.application_status) },
                ].map((s, idx) => (
                  <div key={s.key} className={`status-step-item ${s.done ? 'status-step-item--done' : ''}`}>
                    <div className="status-step-item__circle">
                      {s.done ? <CheckCircle2 size={16} /> : idx + 1}
                    </div>
                    <div className="status-step-item__label">{s.label}</div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Startup Profile Summary */}
            {profile && (
              <Card variant="default" className="dash-summary-card">
                <h2 className="dash-section-title">Pitch & Startup Profile</h2>
                <div className="profile-summary-stack">
                  <div className="summary-block">
                    <span className="summary-block__title">Problem Statement</span>
                    <p className="summary-block__text">{profile.problem_statement || '—'}</p>
                  </div>
                  <div className="summary-block">
                    <span className="summary-block__title">Solution</span>
                    <p className="summary-block__text">{profile.solution || '—'}</p>
                  </div>
                  <div className="summary-block">
                    <span className="summary-block__title">Target Market</span>
                    <p className="summary-block__text">{profile.target_customers || '—'}</p>
                  </div>
                  {profile.pitch_deck_url && (
                    <div className="summary-block">
                      <span className="summary-block__title">Pitch Deck</span>
                      <a
                        href={profile.pitch_deck_url}
                        target="_blank"
                        rel="noreferrer"
                        className="summary-link"
                      >
                        <FileText size={14} />
                        View Pitch Deck <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Jury Feedback (if released) */}
            {feedback.length > 0 && (
              <Card variant="feature" className="feedback-card">
                <div className="feedback-card__header">
                  <Star size={20} className="text-warning" />
                  <h2>Jury Feedback</h2>
                </div>
                <div className="feedback-stack">
                  {feedback.map((fb, i) => (
                    <div key={i} className="feedback-item">
                      {fb.strengths && (
                        <div className="fb-section">
                          <strong>Key Strengths:</strong>
                          <p>{fb.strengths}</p>
                        </div>
                      )}
                      {fb.areas_for_improvement && (
                        <div className="fb-section">
                          <strong>Areas for Improvement:</strong>
                          <p>{fb.areas_for_improvement}</p>
                        </div>
                      )}
                      {fb.general_feedback && (
                        <div className="fb-section">
                          <strong>General Comments:</strong>
                          <p>{fb.general_feedback}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* Column 2: Side Details (Eureka, Team Members, Announcements) */}
          <div className="dash-col dash-col--side">
            {/* Eureka Verification Status Box */}
            <Card variant="icon-feature" className="side-card">
              <div className="side-card__header">
                <ShieldCheck size={18} className="text-primary" />
                <h3>Eureka! Verification</h3>
              </div>
              <div className="side-card__content">
                <div className="eureka-stat-row">
                  <span>NEC Code</span>
                  <code>NEC2685106</code>
                </div>
                <div className="eureka-stat-row">
                  <span>Eureka! Status</span>
                  <Badge variant={eureka?.registration_status === 'registered' ? 'success' : 'warning'}>
                    {eureka?.registration_status === 'registered' ? 'Registered' : 'Will Register'}
                  </Badge>
                </div>
                {eureka?.eureka_team_id && (
                  <div className="eureka-stat-row">
                    <span>Eureka! Team ID</span>
                    <code>{eureka.eureka_team_id}</code>
                  </div>
                )}
                <div className="eureka-stat-row">
                  <span>Verification</span>
                  <StatusBadge status={eureka?.verification_status || 'pending'} />
                </div>
                <Button
                  variant="ghost"
                  fullWidth
                  onClick={() => setIsEurekaModalOpen(true)}
                  style={{ marginTop: 'var(--spacing-md)' }}
                >
                  Edit Eureka! Info
                </Button>
              </div>
            </Card>

            {/* Team Members */}
            <Card variant="icon-feature" className="side-card">
              <div className="side-card__header">
                <Users size={18} />
                <h3>Team Members ({members.length})</h3>
              </div>
              <div className="side-members-list">
                {members.map((m) => (
                  <div key={m.id} className="side-member-item">
                    <div className="side-member-item__avatar">
                      {m.full_name?.charAt(0) || 'M'}
                    </div>
                    <div className="side-member-item__info">
                      <div className="side-member-item__name">
                        {m.full_name} {m.is_leader && <span className="leader-pill">Leader</span>}
                      </div>
                      <div className="side-member-item__contact">{m.email}</div>
                      {m.college && <div className="side-member-item__college">{m.college}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Announcements */}
            <Card variant="icon-feature" className="side-card">
              <div className="side-card__header">
                <Megaphone size={18} className="text-attention" />
                <h3>Broadcast Announcements</h3>
              </div>
              <div className="announcements-list">
                {announcements.length === 0 ? (
                  <p className="no-announcements">No new announcements at this time.</p>
                ) : (
                  announcements.map((ann) => (
                    <div key={ann.id} className="announcement-item">
                      <h4 className="announcement-item__title">{ann.title}</h4>
                      <p className="announcement-item__content">{ann.content}</p>
                      <span className="announcement-item__date">
                        {new Date(ann.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Update Eureka Details Modal */}
      <Modal
        isOpen={isEurekaModalOpen}
        onClose={() => setIsEurekaModalOpen(false)}
        title="Update Eureka! 2026 Registration"
        size="md"
        actions={
          <>
            <Button variant="ghost" onClick={() => setIsEurekaModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleUpdateEureka}
              loading={updatingEureka}
            >
              {eurekaUpdateSuccess ? 'Saved!' : 'Save Details'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleUpdateEureka} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
          <div className="info-box">
            <p>
              Please enter the Eureka! Team ID assigned to your submission on the national Eureka! platform with referral code <strong>NEC2685106</strong>.
            </p>
          </div>

          <Input
            label="Eureka! Team ID"
            value={updateEurekaId}
            onChange={(e) => setUpdateEurekaId(e.target.value)}
            placeholder="e.g. EUR26-85106"
            helperText="From your Eureka! confirmation email"
            required
          />

          <Input
            label="Registration Proof URL"
            type="url"
            value={updateProofUrl}
            onChange={(e) => setUpdateProofUrl(e.target.value)}
            placeholder="https://drive.google.com/..."
            helperText="Link to screenshot or confirmation PDF (public view access)"
            optional
          />
        </form>
      </Modal>
    </div>
  );
};
