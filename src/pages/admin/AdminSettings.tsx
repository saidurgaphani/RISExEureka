import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Settings, Save, Megaphone, Check,
  Users, UserCheck, Shield, AlertCircle,
  RotateCcw, Trash2, Power, CheckCircle2,
  XCircle, Clock, Calendar, Plus, ArrowUp, ArrowDown
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { Badge } from '../../components/ui/Badge';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { EVENT_CONFIG } from '../../config/event.config';
import type { Event, User as AppUser, UserRole, Announcement } from '../../lib/database.types';
import './AdminSettings.css';

export interface TimelineMilestone {
  id: string;
  date: string;
  title: string;
  description: string;
  isActive?: boolean;
}

const DEFAULT_TIMELINE: TimelineMilestone[] = [
  {
    id: '1',
    date: '23 AUG',
    title: 'Registration Deadline',
    description: 'Complete your application and Eureka! verification before 23:59 IST',
    isActive: true,
  },
  {
    id: '2',
    date: '28 AUG',
    title: 'Pitching Event',
    description: 'Campus competition & live jury evaluation',
    isActive: false,
  },
  {
    id: '3',
    date: '29 AUG',
    title: 'Results & Incubation',
    description: 'Awards and incubation onboarding',
    isActive: false,
  },
];

const ROLE_FILTER_OPTIONS = [
  { value: 'staff', label: 'Staff Accounts (Admins & Judges)' },
  { value: 'all', label: 'All Accounts (Include Participants)' },
  { value: 'admin', label: 'Administrators Only' },
  { value: 'judge', label: 'Judges / Pitch Jury Only' },
  { value: 'participant', label: 'Participants Only' },
];

const SORT_OPTIONS = [
  { value: 'role_desc', label: 'Sort: Role (Admin → Judge → Participant)' },
  { value: 'email_asc', label: 'Sort: Email (A to Z)' },
  { value: 'email_desc', label: 'Sort: Email (Z to A)' },
  { value: 'name_asc', label: 'Sort: Full Name (A to Z)' },
  { value: 'created_desc', label: 'Sort: Newest Registered First' },
  { value: 'created_asc', label: 'Sort: Oldest Registered First' },
];

export const AdminSettings: React.FC = () => {
  const { appUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [event, setEvent] = useState<Event | null>(null);

  // Form states
  const [name, setName] = useState<string>(EVENT_CONFIG.NAME);
  const [deadline, setDeadline] = useState<string>('2026-08-23T23:59');
  const [requiredNecId, setRequiredNecId] = useState<string>(EVENT_CONFIG.REQUIRED_NEC_ID);
  const [maxTeamSize, setMaxTeamSize] = useState<number>(EVENT_CONFIG.MAX_TEAM_SIZE);
  const [pitchDuration, setPitchDuration] = useState<number>(EVENT_CONFIG.PITCH_DURATION_MINUTES);
  const [qaDuration, setQaDuration] = useState<number>(EVENT_CONFIG.QA_DURATION_MINUTES);
  const [minShortlistTarget, setMinShortlistTarget] = useState<number>(EVENT_CONFIG.MIN_SHORTLIST_TARGET);
  const [resultsPublished, setResultsPublished] = useState<boolean>(false);
  const [isRegistrationOpen, setIsRegistrationOpen] = useState<boolean>(true);
  const [venue, setVenue] = useState<string>(EVENT_CONFIG.VENUE);

  // Timeline Milestones state
  const [timeline, setTimeline] = useState<TimelineMilestone[]>(DEFAULT_TIMELINE);

  // Announcement state
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annSuccess, setAnnSuccess] = useState(false);
  const [annError, setAnnError] = useState('');

  // User Management state
  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [roleFilter, setRoleFilter] = useState('staff');
  const [sortOption, setSortOption] = useState('role_desc');
  const [userSearch, setUserSearch] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetRole, setTargetRole] = useState<UserRole>('admin');
  const [updatingRole, setUpdatingRole] = useState(false);
  const [roleSuccessMsg, setRoleSuccessMsg] = useState('');
  const [roleErrorMsg, setRoleErrorMsg] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        setUsersList(data as unknown as AppUser[]);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  }, []);

  const fetchAnnouncements = useCallback(async (eventId?: string) => {
    try {
      let query = supabase.from('announcements').select('*').order('created_at', { ascending: false });
      if (eventId) {
        query = query.eq('event_id', eventId);
      }
      const { data, error } = await query;
      if (!error && data) {
        setAnnouncements(data as unknown as Announcement[]);
      }
    } catch (err) {
      console.error('Error fetching announcements:', err);
    }
  }, []);

  const fetchEventConfig = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching event config:', error);
      }

      if (data) {
        const d = data as unknown as Event;
        setEvent(d);
        setName(d.name || EVENT_CONFIG.NAME);
        if (d.registration_deadline) {
          setDeadline(d.registration_deadline.slice(0, 16));
        } else {
          setDeadline('2026-08-23T23:59');
        }
        setRequiredNecId(d.required_nec_id || EVENT_CONFIG.REQUIRED_NEC_ID);
        setMaxTeamSize(d.max_team_size || EVENT_CONFIG.MAX_TEAM_SIZE);
        setPitchDuration(d.pitch_duration_minutes || EVENT_CONFIG.PITCH_DURATION_MINUTES);
        setQaDuration(d.qa_duration_minutes || EVENT_CONFIG.QA_DURATION_MINUTES);
        setMinShortlistTarget(d.min_shortlist_target || EVENT_CONFIG.MIN_SHORTLIST_TARGET);
        setResultsPublished(d.results_published || false);
        setIsRegistrationOpen(d.is_active ?? true);
        setVenue(d.venue || EVENT_CONFIG.VENUE);

        if (d.timeline && Array.isArray(d.timeline) && d.timeline.length > 0) {
          setTimeline(d.timeline);
        }

        await fetchAnnouncements(d.id);
      } else {
        setDeadline('2026-08-23T23:59');
        setIsRegistrationOpen(true);
      }

      await fetchUsers();
    } catch (err) {
      console.error('Error fetching system config:', err);
    } finally {
      setLoading(false);
    }
  }, [fetchAnnouncements, fetchUsers]);

  useEffect(() => {
    fetchEventConfig();
  }, [fetchEventConfig]);

  // Save Settings & Timeline
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    setSaveError('');

    try {
      const payload = {
        name: name.trim() || EVENT_CONFIG.NAME,
        registration_deadline: new Date(deadline).toISOString(),
        required_nec_id: requiredNecId.trim() || EVENT_CONFIG.REQUIRED_NEC_ID,
        max_team_size: maxTeamSize,
        pitch_duration_minutes: pitchDuration,
        qa_duration_minutes: qaDuration,
        min_shortlist_target: minShortlistTarget,
        results_published: resultsPublished,
        is_active: isRegistrationOpen,
        venue: venue.trim() || EVENT_CONFIG.VENUE,
        timeline,
      };

      if (event?.id) {
        let { data, error } = await supabase
          .from('events')
          .update(payload)
          .eq('id', event.id)
          .select()
          .single();

        // If timeline column isn't in cache yet, fallback to saving without timeline
        if (error && error.message?.includes('timeline')) {
          const { timeline: _, ...payloadWithoutTimeline } = payload;
          const retry = await supabase
            .from('events')
            .update(payloadWithoutTimeline)
            .eq('id', event.id)
            .select()
            .single();
          data = retry.data;
          error = retry.error;
        }

        if (error) throw error;
        if (data) setEvent(data as unknown as Event);
      } else {
        let { data, error } = await supabase
          .from('events')
          .insert(payload)
          .select()
          .single();

        if (error && error.message?.includes('timeline')) {
          const { timeline: _, ...payloadWithoutTimeline } = payload;
          const retry = await supabase
            .from('events')
            .insert(payloadWithoutTimeline)
            .select()
            .single();
          data = retry.data;
          error = retry.error;
        }

        if (error) throw error;
        if (data) setEvent(data as unknown as Event);
      }

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err: any) {
      console.error('Failed to update event settings:', err);
      setSaveError(err?.message || 'Failed to save event settings.');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Registration Open/Closed immediately
  const handleToggleRegistrationStatus = async () => {
    const nextStatus = !isRegistrationOpen;
    setIsRegistrationOpen(nextStatus);
    setSavedSuccess(false);
    setSaveError('');

    try {
      if (event?.id) {
        const { error } = await supabase
          .from('events')
          .update({ is_active: nextStatus })
          .eq('id', event.id);

        if (error) throw error;
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      console.error('Failed to toggle registration status:', err);
      setIsRegistrationOpen(!nextStatus);
      setSaveError(err?.message || 'Failed to update registration status.');
    }
  };

  // Timeline Milestone Handlers
  const handleAddMilestone = () => {
    const newId = String(Date.now());
    setTimeline(prev => [
      ...prev,
      {
        id: newId,
        date: 'TBA',
        title: 'New Phase',
        description: 'Milestone description',
        isActive: false,
      },
    ]);
  };

  const handleUpdateMilestone = (id: string, field: keyof TimelineMilestone, value: any) => {
    setTimeline(prev =>
      prev.map(m => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleSetActiveMilestone = (id: string) => {
    setTimeline(prev =>
      prev.map(m => ({ ...m, isActive: m.id === id }))
    );
  };

  const handleRemoveMilestone = (id: string) => {
    if (timeline.length <= 1) {
      alert('Event must have at least one timeline milestone.');
      return;
    }
    setTimeline(prev => prev.filter(m => m.id !== id));
  };

  const handleMoveMilestone = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= timeline.length) return;

    setTimeline(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  // Post Announcement
  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;

    setPostingAnn(true);
    setAnnSuccess(false);
    setAnnError('');

    try {
      let targetEventId = event?.id;
      if (!targetEventId) {
        const { data: latestEvent } = await supabase
          .from('events')
          .select('id')
          .limit(1)
          .maybeSingle();
        targetEventId = latestEvent?.id;
      }

      if (!targetEventId) {
        throw new Error('Event configuration not initialized in database.');
      }

      const { error } = await supabase
        .from('announcements')
        .insert({
          event_id: targetEventId,
          title: annTitle.trim(),
          content: annContent.trim(),
          is_published: true,
          published_at: new Date().toISOString(),
          created_by: appUser?.id || null,
        });

      if (error) throw error;

      setAnnSuccess(true);
      setAnnTitle('');
      setAnnContent('');
      await fetchAnnouncements(targetEventId);
      setTimeout(() => setAnnSuccess(false), 3500);
    } catch (err: any) {
      console.error('Failed to post announcement:', err);
      setAnnError(err?.message || 'Failed to broadcast announcement.');
    } finally {
      setPostingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    if (!confirm('Are you sure you want to remove this announcement?')) return;
    try {
      const { error } = await supabase.from('announcements').delete().eq('id', annId);
      if (error) throw error;
      setAnnouncements(prev => prev.filter(a => a.id !== annId));
    } catch (err) {
      console.error('Failed to delete announcement:', err);
      alert('Failed to delete announcement.');
    }
  };

  const handleAssignRole = async (email: string, role: UserRole) => {
    setRoleSuccessMsg('');
    setRoleErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setRoleErrorMsg('Please enter a valid email address.');
      return;
    }

    setUpdatingRole(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .update({ role })
        .eq('email', cleanEmail)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        setRoleErrorMsg(`User with email "${cleanEmail}" was not found. Have they signed up yet?`);
      } else {
        setRoleSuccessMsg(`Successfully assigned "${role.toUpperCase()}" role to ${cleanEmail}!`);
        setTargetEmail('');
        await fetchUsers();
        setTimeout(() => setRoleSuccessMsg(''), 4000);
      }
    } catch (err: any) {
      console.error('Failed to assign role:', err);
      setRoleErrorMsg(err?.message || 'Failed to update user role.');
    } finally {
      setUpdatingRole(false);
    }
  };

  // Filter & Sort Logic
  const filteredAndSortedUsers = useMemo(() => {
    const filtered = usersList.filter(u => {
      if (roleFilter === 'staff') {
        if (u.role !== 'admin' && u.role !== 'judge') return false;
      } else if (roleFilter !== 'all') {
        if (u.role !== roleFilter) return false;
      }

      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        const matchEmail = u.email.toLowerCase().includes(q);
        const matchName = u.full_name ? u.full_name.toLowerCase().includes(q) : false;
        if (!matchEmail && !matchName) return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      if (sortOption === 'role_desc') {
        const roleOrder: Record<string, number> = { admin: 1, judge: 2, participant: 3 };
        const orderA = roleOrder[a.role] || 99;
        const orderB = roleOrder[b.role] || 99;
        if (orderA !== orderB) return orderA - orderB;
        return a.email.localeCompare(b.email);
      }
      if (sortOption === 'email_asc') return a.email.localeCompare(b.email);
      if (sortOption === 'email_desc') return b.email.localeCompare(a.email);
      if (sortOption === 'name_asc') {
        const nameA = a.full_name || a.email;
        const nameB = b.full_name || b.email;
        return nameA.localeCompare(nameB);
      }
      if (sortOption === 'created_asc') {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      if (sortOption === 'created_desc') {
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      return 0;
    });
  }, [usersList, roleFilter, sortOption, userSearch]);

  const totalStaffCount = useMemo(() => {
    return usersList.filter(u => u.role === 'admin' || u.role === 'judge').length;
  }, [usersList]);

  const totalParticipantCount = useMemo(() => {
    return usersList.filter(u => u.role === 'participant').length;
  }, [usersList]);

  if (loading) {
    return (
      <div className="admin-team-loading">
        <div className="data-table__spinner" style={{ width: '28px', height: '28px' }} />
        <span>Loading system settings & timeline...</span>
      </div>
    );
  }

  return (
    <div className="admin-settings-container">
      {/* Page Header */}
      <div className="admin-page-header">
        <div className="admin-page-header__content">
          <div className="admin-page-header__badge">
            <Settings size={15} />
            <span>Platform Governance</span>
          </div>
          <h1 className="admin-page-header__title">System Settings & Event Timeline</h1>
          <p className="admin-page-header__subtitle">
            Configure event parameters, custom public timeline milestones, broadcast live notices, and manage judge roles.
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="settings-alert settings-alert--success">
          <Check size={18} />
          <span>System configuration and timeline milestones updated successfully.</span>
        </div>
      )}

      {saveError && (
        <div className="settings-alert settings-alert--error">
          <AlertCircle size={18} />
          <span>{saveError}</span>
        </div>
      )}

      {/* Row 1: Event Rules & Announcements */}
      <div className="settings-grid">
        {/* Column 1: Event Configuration */}
        <form onSubmit={handleSaveSettings}>
          <div className="settings-card">
            <div className="settings-section-header">
              <Settings size={18} color="var(--color-primary, #0064e0)" />
              <h2 className="settings-section-title">Event Rules & Constraints</h2>
            </div>

            {/* Prominent Master Registration Status Switch */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 18px',
                borderRadius: 'var(--rounded-xl, 16px)',
                backgroundColor: isRegistrationOpen ? '#eff6ff' : '#fef2f2',
                border: isRegistrationOpen ? '1.5px solid #93c5fd' : '1.5px solid #fca5a5',
                gap: '14px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: isRegistrationOpen ? '#0064e0' : '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                  }}
                >
                  <Power size={20} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#0a1317' }}>
                      Registration Lifecycle Status:
                    </span>
                    <Badge variant={isRegistrationOpen ? 'success' : 'critical'}>
                      {isRegistrationOpen ? 'OPEN / ACTIVE' : 'CLOSED (MANUAL OVERRIDE)'}
                    </Badge>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--color-steel)', margin: '2px 0 0 0' }}>
                    {isRegistrationOpen
                      ? 'Participants can start new applications and submit dossiers until the deadline.'
                      : 'Applications are locked. Landing page & registration routes display "Registrations Closed".'}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant={isRegistrationOpen ? 'outline' : 'primary'}
                size="sm"
                onClick={handleToggleRegistrationStatus}
                style={{
                  backgroundColor: isRegistrationOpen ? '#ffffff' : '#dc2626',
                  color: isRegistrationOpen ? '#dc2626' : '#ffffff',
                  borderColor: isRegistrationOpen ? '#fca5a5' : '#dc2626',
                }}
              >
                {isRegistrationOpen ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                <span>{isRegistrationOpen ? 'Close Registrations Now' : 'Open Registrations Now'}</span>
              </Button>
            </div>

            <div className="settings-fields-stack">
              <Input
                label="Competition Event Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="Registration Deadline (IST) — Default: 23 Aug 2026"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                helperText="Submissions automatically lock upon deadline expiration (23 August 2026, 23:59:59 IST)"
                required
              />

              <Input
                label="Mandatory Eureka! Referral Code"
                value={requiredNecId}
                onChange={(e) => setRequiredNecId(e.target.value)}
                helperText="Official campus code: NEC2685106"
                required
              />

              <div className="settings-row">
                <Input
                  label="Max Team Size"
                  type="number"
                  min="1"
                  max="10"
                  value={String(maxTeamSize)}
                  onChange={(e) => setMaxTeamSize(Number(e.target.value))}
                  required
                />
                <Input
                  label="Min Shortlist Target"
                  type="number"
                  min="1"
                  value={String(minShortlistTarget)}
                  onChange={(e) => setMinShortlistTarget(Number(e.target.value))}
                  helperText="Target finalist count"
                  required
                />
              </div>

              <div className="settings-row">
                <Input
                  label="Pitch Duration (Minutes)"
                  type="number"
                  min="1"
                  value={String(pitchDuration)}
                  onChange={(e) => setPitchDuration(Number(e.target.value))}
                  required
                />
                <Input
                  label="Q&A Defense Duration (Minutes)"
                  type="number"
                  min="1"
                  value={String(qaDuration)}
                  onChange={(e) => setQaDuration(Number(e.target.value))}
                  required
                />
              </div>

              <Input
                label="Default Pitch Venue"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
              />

              {/* Results Published Toggle */}
              <div className="settings-toggle-box">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={resultsPublished}
                    onChange={(e) => setResultsPublished(e.target.checked)}
                  />
                  <div>
                    <span className="toggle-title">Publish Competition Results & Scores</span>
                    <span className="toggle-desc">When enabled, final jury scores and feedback become visible on participant dashboards.</span>
                  </div>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={saving}
              >
                <Save size={14} />
                <span>Save All Settings & Timeline</span>
              </Button>
            </div>
          </div>
        </form>

        {/* Column 2: Live Announcement Broadcast & Management */}
        <div className="settings-card">
          <div className="settings-section-header">
            <Megaphone size={18} color="#d97706" />
            <h2 className="settings-section-title">Broadcast Live Announcement</h2>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--color-steel)', margin: 0 }}>
            Publish a high-priority banner notice visible to all registered participants on their dashboards and landing page.
          </p>

          {annSuccess && (
            <div className="settings-alert settings-alert--success">
              <Check size={16} />
              <span>Broadcast notice dispatched successfully!</span>
            </div>
          )}

          {annError && (
            <div className="settings-alert settings-alert--error">
              <AlertCircle size={16} />
              <span>{annError}</span>
            </div>
          )}

          <form onSubmit={handlePostAnnouncement} className="settings-fields-stack">
            <Input
              label="Announcement Headline"
              placeholder="e.g. Registration Extended to 23 Aug! Check details"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              required
            />

            <Textarea
              label="Detailed Message Content"
              placeholder="Enter detailed announcements, schedule updates, or next steps..."
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              rows={3}
              required
            />

            <Button
              type="submit"
              variant="buy-cta"
              loading={postingAnn}
            >
              <Megaphone size={14} />
              <span>Publish Live Announcement</span>
            </Button>
          </form>

          {/* Active Announcements History */}
          <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink-deep)' }}>
              Active Broadcast Notices ({announcements.length})
            </span>

            {announcements.length === 0 ? (
              <p style={{ fontSize: '12px', color: 'var(--color-steel)', fontStyle: 'italic', margin: 0 }}>
                No active announcements published.
              </p>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--rounded-lg, 8px)',
                    backgroundColor: 'var(--color-surface-soft, #f1f4f7)',
                    border: '1px solid var(--color-hairline-soft, #dee3e9)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink-deep)' }}>
                      {ann.title}
                    </span>
                    <p style={{ fontSize: '12px', color: 'var(--color-steel)', margin: 0, whiteSpace: 'pre-line' }}>
                      {ann.content}
                    </p>
                    <span style={{ fontSize: '11px', color: 'var(--color-stone)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <Clock size={11} />
                      {new Date(ann.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(ann.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteAnnouncement(ann.id)}
                    style={{ color: '#dc2626', padding: '6px' }}
                    title="Delete Announcement"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Event Timeline Milestones Manager */}
      <div className="settings-card">
        <div className="settings-section-header" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Calendar size={18} color="var(--color-primary, #0064e0)" />
            <h2 className="settings-section-title">Event Timeline Milestones Management</h2>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleAddMilestone}
          >
            <Plus size={14} />
            <span>Add Milestone</span>
          </Button>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--color-steel)', margin: 0 }}>
          Customize the timeline dates, milestone titles, and descriptions rendered on the public landing page. Highlight the current active phase.
        </p>

        {/* Live Preview Strip */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-steel)', textTransform: 'uppercase' }}>
            Website Live Timeline Preview
          </span>
          <div className="timeline-preview-strip">
            {timeline.map((m) => (
              <div key={m.id} className="timeline-preview-item">
                <div className={`timeline-preview-dot ${m.isActive ? 'timeline-preview-dot--active' : ''}`} />
                <span className="timeline-preview-date">{m.date || 'TBA'}</span>
                <span className="timeline-preview-title">{m.title || 'Milestone'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Milestones Editor List */}
        <div className="timeline-milestones-list">
          {timeline.map((m, index) => (
            <div
              key={m.id}
              className={`timeline-milestone-card ${m.isActive ? 'timeline-milestone-card--active' : ''}`}
            >
              <div className="timeline-milestone-header">
                <div className="timeline-milestone-badge">
                  <span>Phase {index + 1}</span>
                  {m.isActive && <Badge variant="success">ACTIVE STAGE</Badge>}
                </div>

                <div className="timeline-milestone-actions">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSetActiveMilestone(m.id)}
                    style={{ fontSize: '12px' }}
                  >
                    {m.isActive ? 'Active Stage' : 'Set as Active'}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={index === 0}
                    onClick={() => handleMoveMilestone(index, 'up')}
                    style={{ padding: '6px' }}
                    title="Move Up"
                  >
                    <ArrowUp size={14} />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={index === timeline.length - 1}
                    onClick={() => handleMoveMilestone(index, 'down')}
                    style={{ padding: '6px' }}
                    title="Move Down"
                  >
                    <ArrowDown size={14} />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveMilestone(m.id)}
                    style={{ color: '#dc2626', padding: '6px' }}
                    title="Delete Milestone"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>

              <div className="timeline-milestone-fields">
                <Input
                  label="Date Badge"
                  placeholder="e.g. 23 AUG"
                  value={m.date}
                  onChange={(e) => handleUpdateMilestone(m.id, 'date', e.target.value)}
                  required
                />
                <Input
                  label="Milestone Title"
                  placeholder="e.g. Registration Deadline"
                  value={m.title}
                  onChange={(e) => handleUpdateMilestone(m.id, 'title', e.target.value)}
                  required
                />
                <Input
                  label="Description"
                  placeholder="e.g. Complete your application and Eureka! verification"
                  value={m.description}
                  onChange={(e) => handleUpdateMilestone(m.id, 'description', e.target.value)}
                  required
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <Button
            type="button"
            variant="primary"
            onClick={handleSaveSettings}
            loading={saving}
          >
            <Save size={14} />
            <span>Save Timeline Milestones</span>
          </Button>
        </div>
      </div>

      {/* Row 3: Admin & Judge Role Management */}
      <div className="settings-card">
        <div className="settings-section-header">
          <Shield size={18} color="var(--color-primary, #0064e0)" />
          <h2 className="settings-section-title">Staff Accounts & Privilege Governance</h2>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--color-steel)', margin: 0 }}>
          Grant or revoke Administrator (<code>admin</code>) and Pitch Jury (<code>judge</code>) privileges. By default, only staff accounts are displayed below.
        </p>

        {roleSuccessMsg && (
          <div className="settings-alert settings-alert--success">
            <Check size={16} />
            <span>{roleSuccessMsg}</span>
          </div>
        )}

        {roleErrorMsg && (
          <div className="settings-alert settings-alert--error">
            <AlertCircle size={16} />
            <span>{roleErrorMsg}</span>
          </div>
        )}

        {/* Grant Role Form */}
        <div className="role-grant-box">
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-ink-deep)' }}>
            Elevate Account Privileges
          </span>
          <div className="role-grant-row">
            <div style={{ flex: '1 1 240px' }}>
              <Input
                label="Registered Email Address"
                placeholder="jury@example.com"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
              />
            </div>

            <div style={{ width: '200px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '6px' }}>
                Privilege Level
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as UserRole)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--rounded-lg, 8px)',
                  border: '1px solid var(--color-hairline, #ced0d4)',
                  fontSize: '14px',
                  backgroundColor: '#ffffff',
                  color: 'var(--color-ink)',
                }}
              >
                <option value="admin">Administrator (Full Access)</option>
                <option value="judge">Judge / Pitch Jury</option>
                <option value="participant">Participant (Standard)</option>
              </select>
            </div>

            <Button
              type="button"
              variant="primary"
              onClick={() => handleAssignRole(targetEmail, targetRole)}
              loading={updatingRole}
            >
              <UserCheck size={14} />
              <span>Grant Role</span>
            </Button>
          </div>
        </div>

        {/* User Directory Toolbar (Filter, Sort & Search) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="users-filter-toolbar">
            <div className="users-filter-controls">
              <div style={{ minWidth: '220px' }}>
                <Select
                  options={ROLE_FILTER_OPTIONS}
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                />
              </div>

              <div style={{ minWidth: '240px' }}>
                <Select
                  options={SORT_OPTIONS}
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                />
              </div>

              <div style={{ flex: 1, minWidth: '200px' }}>
                <Input
                  placeholder="Search by email / name..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>

              {(roleFilter !== 'staff' || sortOption !== 'role_desc' || userSearch !== '') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRoleFilter('staff');
                    setSortOption('role_desc');
                    setUserSearch('');
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Reset Filters</span>
                </Button>
              )}
            </div>
          </div>

          {/* Directory Summary Banner */}
          <div className="users-summary-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="users-summary-badge">
                <Users size={13} />
                Showing {filteredAndSortedUsers.length} of {usersList.length} Account(s)
              </span>

              {roleFilter === 'staff' && totalParticipantCount > 0 && (
                <span style={{ fontSize: '12px', color: 'var(--color-steel)' }}>
                  ({totalParticipantCount} participant accounts hidden •{' '}
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: '#0064e0', fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                    onClick={() => setRoleFilter('all')}
                  >
                    View all
                  </button>
                  )
                </span>
              )}
            </div>

            <div style={{ fontSize: '12px', color: 'var(--color-steel)' }}>
              <strong>{totalStaffCount}</strong> Staff (Admins/Judges) • <strong>{totalParticipantCount}</strong> Participants
            </div>
          </div>

          {/* Table */}
          <div className="registrations-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User / Email</th>
                  <th>Full Name</th>
                  <th>Current Privilege</th>
                  <th style={{ textAlign: 'right' }}>Quick Role Switch</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="data-table__empty">
                      No accounts found matching the current filter/search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedUsers.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600, color: 'var(--color-ink-deep)' }}>
                        {u.email}
                      </td>
                      <td style={{ color: 'var(--color-steel)' }}>
                        {u.full_name || '—'}
                      </td>
                      <td>
                        {u.role === 'admin' && <Badge variant="success">ADMINISTRATOR</Badge>}
                        {u.role === 'judge' && <Badge variant="warning">PITCH JURY</Badge>}
                        {u.role === 'participant' && <Badge variant="neutral">PARTICIPANT</Badge>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <select
                          value={u.role}
                          onChange={(e) => handleAssignRole(u.email, e.target.value as UserRole)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 'var(--rounded-full, 100px)',
                            border: '1px solid var(--color-hairline, #ced0d4)',
                            fontSize: '12px',
                            fontWeight: 600,
                            backgroundColor: '#ffffff',
                            color: 'var(--color-ink)',
                            cursor: 'pointer',
                          }}
                        >
                          <option value="participant">Participant</option>
                          <option value="judge">Judge</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
