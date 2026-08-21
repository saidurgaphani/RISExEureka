import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShieldCheck, FileText, CheckCircle2,
  Calendar, ExternalLink, MessageSquare, Save, Users,
  Layers, UserCheck
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import { logger } from '../../lib/logger';
import { EVENT_CONFIG } from '../../config/event.config';
import type {
  Team, TeamMember, StartupProfile,
  EurekaVerification, PitchSlot, AdminNote,
  ApplicationStatus, VerificationStatus
} from '../../lib/database.types';
import './AdminTeamDetail.css';

const APPLICATION_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'verification_pending', label: 'Verification Pending' },
  { value: 'verified', label: 'Verified (Eureka)' },
  { value: 'eligible', label: 'Eligible for Pitch' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'shortlisted', label: 'Shortlisted for Pitch Stage' },
  { value: 'not_shortlisted', label: 'Not Shortlisted' },
  { value: 'ineligible', label: 'Ineligible' },
  { value: 'pitch_completed', label: 'Pitch Completed' },
  { value: 'finalist', label: 'Finalist' },
  { value: 'winner', label: 'Winner' },
];

const VERIFICATION_STATUSES = [
  { value: 'pending', label: 'Pending Verification' },
  { value: 'verified', label: 'Verified (Registered with NEC Code)' },
  { value: 'failed', label: 'Verification Failed (Invalid / Missing Code)' },
];

export const AdminTeamDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Core records
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [profile, setProfile] = useState<StartupProfile | null>(null);
  const [eureka, setEureka] = useState<EurekaVerification | null>(null);
  const [pitchSlot, setPitchSlot] = useState<PitchSlot | null>(null);
  const [adminNotes, setAdminNotes] = useState<AdminNote[]>([]);

  // Mutation states
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus>('submitted');
  const [statusReason, setStatusReason] = useState('');
  const [selectedVerifStatus, setSelectedVerifStatus] = useState<VerificationStatus>('pending');
  const [verifNotes, setVerifNotes] = useState('');
  const [slotTime, setSlotTime] = useState('');
  const [slotVenue, setSlotVenue] = useState('');
  const [newNoteText, setNewNoteText] = useState('');

  // Confirmation Modal
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmModalMessage, setConfirmModalMessage] = useState('');
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchTeamDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);

    try {
      const [
        { data: teamData, error: teamErr },
        { data: membersData },
        { data: profileData },
        { data: eurekaData },
        { data: slotData },
        { data: notesData },
      ] = await Promise.all([
        supabase.from('teams').select('*').eq('id', id).single(),
        supabase.from('team_members').select('*').eq('team_id', id).order('is_leader', { ascending: false }),
        supabase.from('startup_profiles').select('*').eq('team_id', id).maybeSingle(),
        supabase.from('eureka_verifications').select('*').eq('team_id', id).maybeSingle(),
        supabase.from('pitch_slots').select('*').eq('team_id', id).maybeSingle(),
        supabase.from('admin_notes').select('*').eq('team_id', id).order('created_at', { ascending: false }),
      ]);

      if (teamErr) throw teamErr;

      if (teamData) {
        setTeam(teamData as Team);
        setSelectedStatus(teamData.application_status as ApplicationStatus);
      }

      if (membersData) setMembers(membersData as TeamMember[]);
      if (profileData) setProfile(profileData as StartupProfile);

      if (eurekaData) {
        setEureka(eurekaData as EurekaVerification);
        setSelectedVerifStatus(eurekaData.verification_status as VerificationStatus);
        setVerifNotes(eurekaData.verification_notes || '');
      }

      if (slotData) {
        setPitchSlot(slotData as PitchSlot);
        if (slotData.start_time) {
          setSlotTime(new Date(slotData.start_time).toISOString().slice(0, 16));
        }
        setSlotVenue(slotData.venue || '');
      }

      if (notesData) setAdminNotes(notesData as AdminNote[]);
    } catch (err) {
      logger.error('Error loading team details:', err);
      alert('Failed to load team details. Please return to the registrations directory.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTeamDetails();
  }, [fetchTeamDetails]);

  const executeStatusUpdate = async () => {
    if (!id || !team) return;
    setSaving(true);

    try {
      const prevStatus = team.application_status;
      const { data: rpcRes, error } = await supabase.rpc('admin_update_team_status', {
        p_team_id: id,
        p_new_status: selectedStatus,
        p_reason: statusReason.trim() || null,
      });

      if (error) throw error;
      if (rpcRes && (rpcRes as { success?: boolean }).success === false) {
        throw new Error((rpcRes as { error?: string }).error || 'Status update failed.');
      }

      setTeam(prev => prev ? { ...prev, application_status: selectedStatus } : null);
      setStatusReason('');
      showToast('Application status updated successfully!');
      logger.track('admin_status_updated', { teamId: id, from: prevStatus, to: selectedStatus });
      fetchTeamDetails();
    } catch (err) {
      logger.error('Error updating status:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update status.';
      alert(msg);
    } finally {
      setSaving(false);
      setConfirmModalOpen(false);
    }
  };

  const handleUpdateStatus = () => {
    if (selectedStatus === 'ineligible' || selectedStatus === 'not_shortlisted') {
      setConfirmModalMessage(`Are you sure you want to mark "${team?.team_name}" as ${selectedStatus.toUpperCase()}? This will notify the candidate.`);
      setPendingAction(() => executeStatusUpdate);
      setConfirmModalOpen(true);
    } else {
      executeStatusUpdate();
    }
  };

  const handleUpdateEureka = async () => {
    if (!id || !eureka) return;
    setSaving(true);

    try {
      const { data: rpcRes, error } = await supabase.rpc('admin_verify_eureka', {
        p_team_id: id,
        p_status: selectedVerifStatus,
        p_notes: verifNotes.trim() || null,
      });

      if (error) throw error;
      if (rpcRes && (rpcRes as { success?: boolean }).success === false) {
        throw new Error((rpcRes as { error?: string }).error || 'Eureka verification failed.');
      }

      setEureka(prev => prev ? {
        ...prev,
        verification_status: selectedVerifStatus,
        verification_notes: verifNotes.trim() || null,
      } : null);

      showToast('Eureka! verification status updated!');
      logger.track('admin_eureka_verified', { teamId: id, status: selectedVerifStatus });
      fetchTeamDetails();
    } catch (err) {
      logger.error('Error updating Eureka verification:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update Eureka verification.';
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignPitchSlot = async () => {
    if (!id || !team) return;
    setSaving(true);

    try {
      const slotPayload = {
        team_id: id,
        event_id: team.event_id,
        start_time: slotTime ? new Date(slotTime).toISOString() : null,
        venue: slotVenue.trim() || null,
        status: 'scheduled' as const,
      };

      if (pitchSlot?.id) {
        await supabase.from('pitch_slots').update(slotPayload).eq('id', pitchSlot.id);
      } else {
        await supabase.from('pitch_slots').insert(slotPayload);
      }

      showToast('Pitch slot scheduled successfully!');
      logger.track('admin_pitch_slot_assigned', { teamId: id, slotTime, venue: slotVenue });
      fetchTeamDetails();
    } catch (err) {
      logger.error('Error assigning pitch slot:', err);
      alert('Failed to assign pitch slot.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newNoteText.trim()) return;

    try {
      const { error } = await supabase.from('admin_notes').insert({
        team_id: id,
        note: newNoteText.trim(),
        created_at: new Date().toISOString(),
      });

      if (error) throw error;

      setNewNoteText('');
      showToast('Internal evaluation note appended!');
      fetchTeamDetails();
    } catch (err) {
      logger.error('Error adding admin note:', err);
      alert('Failed to add internal note.');
    }
  };

  if (loading) {
    return (
      <div className="admin-team-loading">
        <div className="data-table__spinner" style={{ width: '28px', height: '28px' }} />
        <span>Loading candidate dossier & verification records...</span>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="admin-team-loading">
        <h2>Team Dossier Not Found</h2>
        <p>The requested application does not exist or has been removed.</p>
        <Button variant="primary" size="sm" onClick={() => navigate('/admin/registrations')}>
          <ArrowLeft size={14} />
          <span>Back to Registrations</span>
        </Button>
      </div>
    );
  }

  const leader = members.find(m => m.is_leader);
  const additionalMembers = members.filter(m => !m.is_leader);

  return (
    <div className="admin-team-detail-container">
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '80px',
          right: '32px',
          backgroundColor: '#065f46',
          color: '#ffffff',
          padding: '12px 20px',
          borderRadius: '100px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          zIndex: 9999,
          fontWeight: 600,
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & Navigation */}
      <div className="admin-team-header">
        <div className="admin-team-header__top-row">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/registrations')}
          >
            <ArrowLeft size={14} />
            <span>Back to Registrations</span>
          </Button>

          <div style={{ display: 'inline-flex', gap: '8px' }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchTeamDetails}
            >
              <span>Refresh Dossier</span>
            </Button>
          </div>
        </div>

        {/* Identity & Status Overview Banner */}
        <div className="admin-team-header__main-row">
          <div className="admin-team-header__info">
            <div className="admin-team-header__meta-chips">
              <span className="admin-team-header__reg-id">
                {team.registration_id || 'DRAFT APPLICATION'}
              </span>
              <StatusBadge status={team.application_status} />
              <Badge variant={eureka?.verification_status === 'verified' ? 'success' : 'warning'}>
                {eureka?.verification_status === 'verified' ? 'Eureka! Code Verified' : 'Eureka Verification Pending'}
              </Badge>
            </div>
            <h1 className="admin-team-header__title">{team.team_name}</h1>
            <p className="admin-team-header__subtitle">
              Domain: <strong style={{ color: '#0f172a', textTransform: 'capitalize' }}>{team.startup_domain?.replace('_', ' ')}</strong> • Stage: <strong style={{ color: '#0f172a', textTransform: 'capitalize' }}>{team.startup_stage}</strong> • Team Size: <strong>{team.team_size} members</strong>
            </p>
          </div>

          <div className="admin-team-header__status-panel">
            <div style={{ fontSize: '12px', color: 'var(--color-steel)' }}>Submitted At:</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink-deep)' }}>
              {team.submitted_at ? new Date(team.submitted_at).toLocaleString() : 'Not Yet Submitted'}
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Main Layout */}
      <div className="admin-detail-layout">
        {/* Left Column: Comprehensive Dossier */}
        <div className="admin-detail-column">
          {/* 1. Team & Candidate Information */}
          <div className="dossier-card">
            <div className="dossier-card__header">
              <div className="dossier-card__title-wrap">
                <Users size={18} color="var(--color-primary)" />
                <h2 className="dossier-card__title">Candidate & Team Structure</h2>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-steel)' }}>
                {members.length} Member(s) Registered
              </span>
            </div>

            {/* Leader Bio Grid */}
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-primary)', marginBottom: '10px' }}>
                Team Leader (Point of Contact)
              </div>
              <div className="dossier-grid">
                <div className="dossier-item">
                  <span className="dossier-label">Full Name</span>
                  <span className="dossier-val">{leader?.full_name || 'N/A'}</span>
                </div>
                <div className="dossier-item">
                  <span className="dossier-label">Email Address</span>
                  <span className="dossier-val">{leader?.email || 'N/A'}</span>
                </div>
                <div className="dossier-item">
                  <span className="dossier-label">Phone Number</span>
                  <span className="dossier-val">{leader?.phone || 'N/A'}</span>
                </div>
                <div className="dossier-item">
                  <span className="dossier-label">College / Institute</span>
                  <span className="dossier-val">{leader?.college || 'N/A'}</span>
                </div>
                <div className="dossier-item">
                  <span className="dossier-label">City</span>
                  <span className="dossier-val">{leader?.city || 'N/A'}</span>
                </div>
                <div className="dossier-item">
                  <span className="dossier-label">Year of Study</span>
                  <span className="dossier-val">
                    {leader?.year_of_study ? `Year ${leader.year_of_study}` : (leader?.is_student ? 'Student' : '—')}
                  </span>
                </div>
              </div>
            </div>

            {/* Additional Members */}
            {additionalMembers.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-steel)', marginBottom: '10px' }}>
                  Co-Founders / Team Members
                </div>
                <div className="dossier-members-list">
                  {additionalMembers.map((m) => (
                    <div key={m.id} className="dossier-member-card">
                      <div className="dossier-member-info">
                        <span className="dossier-member-name">{m.full_name}</span>
                        <span className="dossier-member-meta">
                          {m.email} • {m.phone} • {m.college || 'Same College'}
                        </span>
                      </div>
                      <Badge variant="neutral">Member #{m.member_number}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Startup Proposal & Innovation Narrative */}
          <div className="dossier-card">
            <div className="dossier-card__header">
              <div className="dossier-card__title-wrap">
                <Layers size={18} color="var(--color-primary)" />
                <h2 className="dossier-card__title">Startup Pitch & Innovation Proposal</h2>
              </div>
            </div>

            <div className="dossier-narrative-group">
              <div className="dossier-narrative-block">
                <span className="dossier-label">1. Problem Statement & Market Need</span>
                <p className="dossier-narrative-text">
                  {profile?.problem_statement || 'No problem statement submitted.'}
                </p>
              </div>

              <div className="dossier-narrative-block">
                <span className="dossier-label">2. Solution & Core Product Features</span>
                <p className="dossier-narrative-text">
                  {profile?.solution || 'No solution description submitted.'}
                </p>
              </div>

              <div className="dossier-narrative-block">
                <span className="dossier-label">3. Unique Selling Proposition & Innovation</span>
                <p className="dossier-narrative-text">
                  {profile?.usp_innovation || 'No USP details submitted.'}
                </p>
              </div>

              <div className="dossier-narrative-block">
                <span className="dossier-label">4. Target Customers & Market Opportunity</span>
                <p className="dossier-narrative-text">
                  {profile?.target_customers || 'No customer segments specified.'}
                </p>
              </div>

              <div className="dossier-narrative-block">
                <span className="dossier-label">5. Business Model & Monetization Strategy</span>
                <p className="dossier-narrative-text">
                  {profile?.business_model || 'No business model specified.'}
                </p>
              </div>

              {profile?.current_traction && (
                <div className="dossier-narrative-block">
                  <span className="dossier-label">6. Current Traction & Validation</span>
                  <p className="dossier-narrative-text">{profile.current_traction}</p>
                </div>
              )}

              {/* Attachments & Resource Links */}
              <div className="dossier-links-row">
                {profile?.pitch_deck_url && (
                  <a
                    href={profile.pitch_deck_url}
                    target="_blank"
                    rel="noreferrer"
                    className="dossier-link-button"
                  >
                    <FileText size={14} />
                    <span>Open Pitch Deck Presentation</span>
                    <ExternalLink size={12} />
                  </a>
                )}

                {profile?.demo_url && (
                  <a
                    href={profile.demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="dossier-link-button"
                  >
                    <ExternalLink size={14} />
                    <span>Prototype / Live Demo</span>
                  </a>
                )}

                {profile?.website_url && (
                  <a
                    href={profile.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="dossier-link-button"
                  >
                    <ExternalLink size={14} />
                    <span>Company Website</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 3. Internal Notes & Audit Trail */}
          <div className="dossier-card">
            <div className="dossier-card__header">
              <div className="dossier-card__title-wrap">
                <MessageSquare size={18} color="var(--color-primary)" />
                <h2 className="dossier-card__title">Internal Review Notes & Audit Trail</h2>
              </div>
            </div>

            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '8px' }}>
              <div style={{ flex: 1 }}>
                <Input
                  placeholder="Record internal evaluation note or jury remark..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" size="sm">
                <span>Add Note</span>
              </Button>
            </form>

            <div className="admin-notes-timeline">
              {adminNotes.length === 0 ? (
                <p style={{ color: 'var(--color-steel)', fontSize: '13px', margin: 0 }}>
                  No internal notes recorded yet.
                </p>
              ) : (
                adminNotes.map(n => (
                  <div key={n.id} className="admin-note-entry">
                    <span className="admin-note-text">{n.note}</span>
                    <span className="admin-note-date">{new Date(n.created_at).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Operational Controls Sidebar */}
        <div className="admin-detail-column">
          {/* Action 1: Application Lifecycle Status */}
          <div className="control-card">
            <div className="control-card__header">
              <UserCheck size={18} color="var(--color-primary)" />
              <h3 className="control-card__title">Lifecycle Status Control</h3>
            </div>

            <div className="control-card__form">
              <Select
                label="Application Status"
                options={APPLICATION_STATUSES}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as ApplicationStatus)}
              />

              <Input
                label="Status Transition Rationale"
                placeholder="e.g. Shortlisted for Pitch Round 1"
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
              />

              <Button
                variant="primary"
                onClick={handleUpdateStatus}
                loading={saving}
                fullWidth
              >
                <Save size={14} />
                <span>Update Application Status</span>
              </Button>
            </div>
          </div>

          {/* Action 2: Eureka! Verification */}
          <div className="control-card">
            <div className="control-card__header">
              <ShieldCheck size={18} color="var(--color-primary)" />
              <h3 className="control-card__title">Eureka! Referral Verification</h3>
            </div>

            <div className="control-card__form">
              <div style={{ backgroundColor: 'var(--color-surface-soft)', padding: '12px', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-steel)' }}>
                  Submitted Eureka Team ID:
                </div>
                <div style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--color-ink-deep)', marginTop: '2px' }}>
                  {eureka?.eureka_team_id || 'Not Provided'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-steel)', marginTop: '4px' }}>
                  Required Referral Code: <strong>{EVENT_CONFIG.REQUIRED_NEC_ID}</strong>
                </div>
              </div>

              {eureka?.proof_file_path && (
                <a
                  href={eureka.proof_file_path}
                  target="_blank"
                  rel="noreferrer"
                  className="dossier-link-button"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <FileText size={14} />
                  <span>View Uploaded Registration Proof</span>
                </a>
              )}

              <Select
                label="Verification Result"
                options={VERIFICATION_STATUSES}
                value={selectedVerifStatus}
                onChange={(e) => setSelectedVerifStatus(e.target.value as VerificationStatus)}
              />

              <Input
                label="Verification Remarks"
                placeholder="e.g. Verified on E-Cell IIT Bombay portal"
                value={verifNotes}
                onChange={(e) => setVerifNotes(e.target.value)}
              />

              <Button
                variant="primary"
                onClick={handleUpdateEureka}
                loading={saving}
                fullWidth
              >
                <Save size={14} />
                <span>Save Verification Result</span>
              </Button>
            </div>
          </div>

          {/* Action 3: Pitch Slot Scheduling */}
          <div className="control-card">
            <div className="control-card__header">
              <Calendar size={18} color="var(--color-primary)" />
              <h3 className="control-card__title">Pitch Slot Scheduling</h3>
            </div>

            <div className="control-card__form">
              <Input
                label="Pitch Start Date & Time"
                type="datetime-local"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
              />

              <Input
                label="Pitch Stage / Auditorium Venue"
                value={slotVenue}
                placeholder="e.g. Main Auditorium Stage A"
                onChange={(e) => setSlotVenue(e.target.value)}
              />

              <Button
                variant="primary"
                onClick={handleAssignPitchSlot}
                loading={saving}
                fullWidth
              >
                <Calendar size={14} />
                <span>Schedule Pitch Slot</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title="Confirm Status Transition"
        size="sm"
        actions={
          <div style={{ display: 'inline-flex', gap: '8px' }}>
            <Button variant="ghost" size="sm" onClick={() => setConfirmModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (pendingAction) pendingAction();
              }}
              loading={saving}
            >
              Confirm Update
            </Button>
          </div>
        }
      >
        <p style={{ color: 'var(--color-charcoal)', fontSize: '14px', lineHeight: 1.5, margin: 0 }}>
          {confirmModalMessage}
        </p>
      </Modal>
    </div>
  );
};
