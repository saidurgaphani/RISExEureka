import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShieldCheck, FileText,
  ExternalLink, Calendar, MessageSquare, Save
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type {
  Team, TeamMember, StartupProfile, EurekaVerification,
  PitchSlot, AdminNote, ApplicationStatus, VerificationStatus
} from '../../lib/database.types';
import './AdminTeamDetail.css';

const APPLICATION_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'verification_pending', label: 'Verification Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'eligible', label: 'Eligible' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'not_shortlisted', label: 'Not Shortlisted' },
  { value: 'ineligible', label: 'Ineligible' },
  { value: 'pitch_completed', label: 'Pitch Completed' },
  { value: 'finalist', label: 'Finalist' },
  { value: 'winner', label: 'Winner' },
];

const VERIFICATION_STATUSES = [
  { value: 'pending', label: 'Pending Verification' },
  { value: 'verified', label: 'Verified (NEC2685106 Confirmed)' },
  { value: 'failed', label: 'Failed (Invalid / Missing NEC Code)' },
];

export const AdminTeamDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { appUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [profile, setProfile] = useState<StartupProfile | null>(null);
  const [eureka, setEureka] = useState<EurekaVerification | null>(null);
  const [pitchSlot, setPitchSlot] = useState<PitchSlot | null>(null);
  const [adminNotes, setAdminNotes] = useState<AdminNote[]>([]);

  // State update fields
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus>('submitted');
  const [statusReason, setStatusReason] = useState('');
  const [selectedVerifStatus, setSelectedVerifStatus] = useState<VerificationStatus>('pending');
  const [verifNotes, setVerifNotes] = useState('');
  const [newNoteText, setNewNoteText] = useState('');

  // Pitch Slot fields
  const [slotTime, setSlotTime] = useState('');
  const [slotVenue, setSlotVenue] = useState('Auditorium Main Stage');

  const fetchTeamDetails = async () => {
    if (!id) return;
    setLoading(true);

    try {
      // 1. Team
      const { data: teamData } = await supabase
        .from('teams')
        .select('*')
        .eq('id', id)
        .single();

      if (teamData) {
        const t = teamData as unknown as Team;
        setTeam(t);
        setSelectedStatus(t.application_status as ApplicationStatus);

        // 2. Members
        const { data: membersData } = await supabase
          .from('team_members')
          .select('*')
          .eq('team_id', id)
          .order('member_number');
        if (membersData) setMembers(membersData as unknown as TeamMember[]);

        // 3. Profile
        const { data: profileData } = await supabase
          .from('startup_profiles')
          .select('*')
          .eq('team_id', id)
          .single();
        if (profileData) setProfile(profileData as unknown as StartupProfile);

        // 4. Eureka
        const { data: eurekaData } = await supabase
          .from('eureka_verifications')
          .select('*')
          .eq('team_id', id)
          .single();
        if (eurekaData) {
          const e = eurekaData as unknown as EurekaVerification;
          setEureka(e);
          setSelectedVerifStatus(e.verification_status as VerificationStatus);
          setVerifNotes(e.verification_notes || '');
        }

        // 5. Pitch Slot
        const { data: slotData } = await supabase
          .from('pitch_slots')
          .select('*')
          .eq('team_id', id)
          .single();
        if (slotData) {
          const s = slotData as unknown as PitchSlot;
          setPitchSlot(s);
          if (s.start_time) setSlotTime(s.start_time.slice(0, 16));
          if (s.venue) setSlotVenue(s.venue);
        }

        // 6. Notes
        const { data: notesData } = await supabase
          .from('admin_notes')
          .select('*')
          .eq('team_id', id)
          .order('created_at', { ascending: false });
        if (notesData) setAdminNotes(notesData as unknown as AdminNote[]);
      }
    } catch (err) {
      console.error('Error fetching team details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamDetails();
  }, [id]);

  const handleUpdateStatus = async () => {
    if (!id || !team) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('teams')
        .update({ application_status: selectedStatus })
        .eq('id', id);

      if (error) throw error;

      if (statusReason.trim() && appUser) {
        await supabase.from('admin_notes').insert({
          team_id: id,
          note: `Status changed to ${selectedStatus}: ${statusReason}`,
          created_by: appUser.id,
        });
      }

      setTeam(prev => prev ? { ...prev, application_status: selectedStatus } : null);
      setStatusReason('');
      alert('Application status updated successfully!');
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEureka = async () => {
    if (!id || !eureka) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('eureka_verifications')
        .update({
          verification_status: selectedVerifStatus,
          verification_notes: verifNotes.trim() || null,
          verified_at: new Date().toISOString(),
          verified_by: appUser?.id || null,
        })
        .eq('team_id', id);

      if (error) throw error;

      setEureka(prev => prev ? {
        ...prev,
        verification_status: selectedVerifStatus,
        verification_notes: verifNotes.trim() || null,
      } : null);

      alert('Eureka verification status saved!');
    } catch (err) {
      console.error('Error updating Eureka verification:', err);
      alert('Failed to update Eureka verification.');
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
        const { data: newSlot } = await supabase.from('pitch_slots').insert(slotPayload).select().single();
        if (newSlot) setPitchSlot(newSlot as unknown as PitchSlot);
      }

      alert('Pitch slot scheduled!');
    } catch (err) {
      console.error('Error scheduling pitch slot:', err);
      alert('Failed to schedule pitch slot.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newNoteText.trim() || !appUser) return;

    try {
      const { data: newNote, error } = await supabase
        .from('admin_notes')
        .insert({
          team_id: id,
          note: newNoteText.trim(),
          created_by: appUser.id,
        })
        .select()
        .single();

      if (error) throw error;
      if (newNote) {
        setAdminNotes(prev => [newNote as unknown as AdminNote, ...prev]);
        setNewNoteText('');
      }
    } catch (err) {
      console.error('Error adding note:', err);
    }
  };

  if (loading) {
    return (
      <div className="admin-team-loading">
        <div className="data-table__spinner" style={{ width: '32px', height: '32px' }} />
        <p>Loading team application dossier...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="container" style={{ padding: 'var(--spacing-section) 0' }}>
        <p>Team not found.</p>
        <Button variant="ghost" onClick={() => navigate('/admin/registrations')}>
          Back to Registrations
        </Button>
      </div>
    );
  }

  return (
    <div className="admin-team-detail-page">
      <div className="container">
        {/* Top Back & Header */}
        <div className="admin-detail-header">
          <Button
            variant="ghost"
            onClick={() => navigate('/admin/registrations')}
            icon={<ArrowLeft size={16} />}
            className="back-link"
          >
            Back to Registrations
          </Button>

          <div className="detail-title-row">
            <div>
              <div className="detail-meta-tags">
                <span className="detail-reg-id">{team.registration_id || 'DRAFT'}</span>
                <StatusBadge status={team.application_status} />
              </div>
              <h1 className="detail-team-name">{team.team_name}</h1>
              <p className="detail-team-sub">
                Submitted on {team.submitted_at ? new Date(team.submitted_at).toLocaleDateString() : 'Draft'} • {team.team_size} Member(s)
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Workspace Grid */}
        <div className="admin-detail-grid">
          {/* Left Column: Full Application Data Dossier */}
          <div className="admin-detail-dossier">
            {/* Step 1: Team & Domain */}
            <Card variant="feature" className="dossier-card">
              <h2 className="dossier-card__title">1. Team & Startup Profile</h2>
              <div className="dossier-grid">
                <div>
                  <span className="dossier-label">Startup Stage</span>
                  <span className="dossier-val">{team.startup_stage.toUpperCase()}</span>
                </div>
                <div>
                  <span className="dossier-label">Domain</span>
                  <span className="dossier-val">{team.startup_domain.replace('_', ' ').toUpperCase()}</span>
                </div>
                <div>
                  <span className="dossier-label">Participant Type</span>
                  <span className="dossier-val">{team.participant_type.replace('_', ' ')}</span>
                </div>
              </div>
            </Card>

            {/* Step 2 & 3: Team Roster */}
            <Card variant="feature" className="dossier-card">
              <h2 className="dossier-card__title">2. Team Roster ({members.length})</h2>
              <div className="dossier-members">
                {members.map(m => (
                  <div key={m.id} className="dossier-member-box">
                    <div className="dossier-member-header">
                      <strong>{m.full_name}</strong>
                      {m.is_leader && <Badge variant="attention">Team Leader</Badge>}
                    </div>
                    <div className="dossier-member-details">
                      <span>Email: {m.email}</span>
                      <span>Phone: {m.phone}</span>
                      {m.college && <span>College: {m.college}</span>}
                      {m.city && <span>City: {m.city}</span>}
                      {m.year_of_study && <span>Year: {m.year_of_study}</span>}
                      {m.linkedin && (
                        <a href={m.linkedin} target="_blank" rel="noreferrer" className="dossier-link">
                          LinkedIn Profile <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Step 4: Pitch Info & Traction */}
            {profile && (
              <Card variant="feature" className="dossier-card">
                <h2 className="dossier-card__title">3. Pitch Information</h2>
                <div className="dossier-stack">
                  <div className="dossier-block">
                    <span className="dossier-label">Problem Statement</span>
                    <p>{profile.problem_statement || '—'}</p>
                  </div>
                  <div className="dossier-block">
                    <span className="dossier-label">Proposed Solution</span>
                    <p>{profile.solution || '—'}</p>
                  </div>
                  <div className="dossier-block">
                    <span className="dossier-label">Target Customers / Market</span>
                    <p>{profile.target_customers || '—'}</p>
                  </div>
                  <div className="dossier-block">
                    <span className="dossier-label">USP / Innovation</span>
                    <p>{profile.usp_innovation || '—'}</p>
                  </div>
                  <div className="dossier-block">
                    <span className="dossier-label">Business Model</span>
                    <p>{profile.business_model || '—'}</p>
                  </div>
                  {profile.current_traction && (
                    <div className="dossier-block">
                      <span className="dossier-label">Current Traction</span>
                      <p>{profile.current_traction}</p>
                    </div>
                  )}

                  {/* Links Row */}
                  <div className="dossier-links-row">
                    {profile.pitch_deck_url && (
                      <a href={profile.pitch_deck_url} target="_blank" rel="noreferrer" className="dossier-pill-link">
                        <FileText size={14} /> Pitch Deck <ExternalLink size={12} />
                      </a>
                    )}
                    {profile.demo_url && (
                      <a href={profile.demo_url} target="_blank" rel="noreferrer" className="dossier-pill-link">
                        Video / Demo <ExternalLink size={12} />
                      </a>
                    )}
                    {profile.website_url && (
                      <a href={profile.website_url} target="_blank" rel="noreferrer" className="dossier-pill-link">
                        Website <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Right Column: Admin Operations, Status, Eureka Verification & Notes */}
          <div className="admin-detail-ops">
            {/* Status Change Control */}
            <Card variant="checkout-summary" className="ops-card">
              <h3 className="ops-card__title">Application Status Control</h3>
              <div className="ops-fields">
                <Select
                  label="Current Status"
                  options={APPLICATION_STATUSES}
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as ApplicationStatus)}
                />
                <Input
                  label="Reason / Audit Note (Optional)"
                  placeholder="e.g. Shortlisted for Round 1 based on traction"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                />
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleUpdateStatus}
                  loading={saving}
                  icon={<Save size={16} />}
                >
                  Save Status Update
                </Button>
              </div>
            </Card>

            {/* Eureka Verification Control */}
            <Card variant="checkout-summary" className="ops-card">
              <div className="ops-card__header-row">
                <ShieldCheck size={18} className="text-primary" />
                <h3 className="ops-card__title">Eureka! Verification</h3>
              </div>
              <div className="ops-fields">
                <div className="eureka-inspect-box">
                  <div><strong>Required Code:</strong> <code>NEC2685106</code></div>
                  <div><strong>Reported Status:</strong> {eureka?.registration_status || 'Unconfirmed'}</div>
                  <div><strong>Eureka! Team ID:</strong> <code>{eureka?.eureka_team_id || 'Not provided'}</code></div>
                  {eureka?.proof_url && (
                    <a href={eureka.proof_url} target="_blank" rel="noreferrer" className="dossier-link" style={{ marginTop: '4px', display: 'inline-flex' }}>
                      View Uploaded Proof <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                <Select
                  label="Verification Decision"
                  options={VERIFICATION_STATUSES}
                  value={selectedVerifStatus}
                  onChange={(e) => setSelectedVerifStatus(e.target.value as VerificationStatus)}
                />

                <Input
                  label="Admin Verification Notes"
                  placeholder="e.g. Confirmed on Eureka portal backend"
                  value={verifNotes}
                  onChange={(e) => setVerifNotes(e.target.value)}
                />

                <Button
                  variant="buy-cta"
                  fullWidth
                  onClick={handleUpdateEureka}
                  loading={saving}
                >
                  Confirm Eureka Verification
                </Button>
              </div>
            </Card>

            {/* Pitch Slot Scheduler */}
            <Card variant="checkout-summary" className="ops-card">
              <div className="ops-card__header-row">
                <Calendar size={18} className="text-attention" />
                <h3 className="ops-card__title">Pitch Slot Scheduling</h3>
              </div>
              <div className="ops-fields">
                <Input
                  label="Pitch Date & Time"
                  type="datetime-local"
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                />
                <Input
                  label="Venue / Auditorium Room"
                  value={slotVenue}
                  onChange={(e) => setSlotVenue(e.target.value)}
                  placeholder="e.g. Main Auditorium Stage"
                />
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={handleAssignPitchSlot}
                  loading={saving}
                >
                  Save Pitch Schedule
                </Button>
              </div>
            </Card>

            {/* Internal Admin Notes */}
            <Card variant="checkout-summary" className="ops-card">
              <div className="ops-card__header-row">
                <MessageSquare size={18} />
                <h3 className="ops-card__title">Internal Notes & History</h3>
              </div>
              <form onSubmit={handleAddNote} className="note-input-row">
                <Input
                  placeholder="Add an internal organizer note..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                />
                <Button type="submit" variant="ghost">Add</Button>
              </form>
              <div className="admin-notes-timeline">
                {adminNotes.length === 0 ? (
                  <span className="no-notes-hint">No notes logged yet.</span>
                ) : (
                  adminNotes.map(n => (
                    <div key={n.id} className="note-timeline-item">
                      <p className="note-text">{n.note}</p>
                      <span className="note-date">
                        {new Date(n.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
