import React, { useEffect, useState, useMemo } from 'react';
import {
  Settings, Save, Megaphone, Check,
  Users, UserCheck, Shield, AlertCircle,
  RotateCcw
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { Badge } from '../../components/ui/Badge';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Event, User as AppUser, UserRole } from '../../lib/database.types';
import './AdminSettings.css';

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
  const [event, setEvent] = useState<Event | null>(null);

  // Form states
  const [name, setName] = useState('RISExEureka!');
  const [deadline, setDeadline] = useState('2026-09-30T23:59');
  const [requiredNecId, setRequiredNecId] = useState('NEC2685106');
  const [maxTeamSize, setMaxTeamSize] = useState(3);
  const [pitchDuration, setPitchDuration] = useState(2);
  const [qaDuration, setQaDuration] = useState(3);
  const [minShortlistTarget, setMinShortlistTarget] = useState(20);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [venue, setVenue] = useState('Auditorium Main Stage, NEC Campus');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annSuccess, setAnnSuccess] = useState(false);

  // User Management state
  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [roleFilter, setRoleFilter] = useState('staff'); // DEFAULT: Only Admin & Judge accounts
  const [sortOption, setSortOption] = useState('role_desc');
  const [userSearch, setUserSearch] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetRole, setTargetRole] = useState<UserRole>('admin');
  const [updatingRole, setUpdatingRole] = useState(false);
  const [roleSuccessMsg, setRoleSuccessMsg] = useState('');
  const [roleErrorMsg, setRoleErrorMsg] = useState('');

  const fetchUsers = async () => {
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
  };

  useEffect(() => {
    const fetchEventConfig = async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from('events')
          .select('*')
          .eq('is_active', true)
          .single();

        if (data) {
          const d = data as unknown as Event;
          setEvent(d);
          setName(d.name);
          if (d.registration_deadline) {
            setDeadline(d.registration_deadline.slice(0, 16));
          }
          setRequiredNecId(d.required_nec_id || 'NEC2685106');
          setMaxTeamSize(d.max_team_size || 3);
          setPitchDuration(d.pitch_duration_minutes || 2);
          setQaDuration(d.qa_duration_minutes || 3);
          setMinShortlistTarget(d.min_shortlist_target || 20);
          setResultsPublished(d.results_published || false);
          setVenue(d.venue || 'Auditorium Main Stage, NEC Campus');
        }

        await fetchUsers();
      } catch (err) {
        console.error('Error fetching event config:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEventConfig();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setSaving(true);
    setSavedSuccess(false);

    try {
      const { error } = await supabase
        .from('events')
        .update({
          name,
          registration_deadline: new Date(deadline).toISOString(),
          required_nec_id: requiredNecId.trim(),
          max_team_size: maxTeamSize,
          pitch_duration_minutes: pitchDuration,
          qa_duration_minutes: qaDuration,
          min_shortlist_target: minShortlistTarget,
          results_published: resultsPublished,
          venue: venue.trim(),
        })
        .eq('id', event.id);

      if (error) throw error;

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to update event settings:', err);
    } finally {
      setSaving(false);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;

    setPostingAnn(true);
    setAnnSuccess(false);

    try {
      const { error } = await supabase
        .from('announcements')
        .insert({
          title: annTitle.trim(),
          content: annContent.trim(),
          is_pinned: true,
          created_by_user_id: appUser?.id || null,
        });

      if (error) throw error;

      setAnnSuccess(true);
      setAnnTitle('');
      setAnnContent('');
      setTimeout(() => setAnnSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to post announcement:', err);
    } finally {
      setPostingAnn(false);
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
    // 1. Role Filter
    const filtered = usersList.filter(u => {
      // Role filter
      if (roleFilter === 'staff') {
        if (u.role !== 'admin' && u.role !== 'judge') return false;
      } else if (roleFilter !== 'all') {
        if (u.role !== roleFilter) return false;
      }

      // Search Query
      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        const matchEmail = u.email.toLowerCase().includes(q);
        const matchName = u.full_name ? u.full_name.toLowerCase().includes(q) : false;
        if (!matchEmail && !matchName) return false;
      }

      return true;
    });

    // 2. Sort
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
        <span>Loading system settings & user roles...</span>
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
          <h1 className="admin-page-header__title">System Settings & Role Management</h1>
          <p className="admin-page-header__subtitle">
            Configure event parameters, registration constraints, broadcast live notices, and manage judge roles.
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="settings-alert settings-alert--success">
          <Check size={18} />
          <span>Event rules & constraints have been updated and saved to the database.</span>
        </div>
      )}

      <div className="settings-grid">
        {/* Column 1: Event Configuration */}
        <form onSubmit={handleSaveSettings}>
          <div className="settings-card">
            <div className="settings-section-header">
              <Settings size={18} color="var(--color-primary, #0064e0)" />
              <h2 className="settings-section-title">Event Rules & Constraints</h2>
            </div>

            <div className="settings-fields-stack">
              <Input
                label="Competition Event Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="Registration Deadline (IST)"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                helperText="Submissions are automatically locked upon deadline expiration"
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
                    <span className="toggle-title">Publish Competition Results & Feedback</span>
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
                <span>Save Configuration</span>
              </Button>
            </div>
          </div>
        </form>

        {/* Column 2: Live Announcement Broadcast */}
        <div className="settings-card">
          <div className="settings-section-header">
            <Megaphone size={18} color="#d97706" />
            <h2 className="settings-section-title">Broadcast Live Announcement</h2>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--color-steel)', margin: 0 }}>
            Publish a high-priority banner notice visible to all registered participants on their dashboards.
          </p>

          {annSuccess && (
            <div className="settings-alert settings-alert--success">
              <Check size={16} />
              <span>Broadcast notice dispatched successfully!</span>
            </div>
          )}

          <form onSubmit={handlePostAnnouncement} className="settings-fields-stack">
            <Input
              label="Announcement Headline"
              placeholder="e.g. Round 1 Shortlist Announced! Check your dashboard"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              required
            />

            <Textarea
              label="Detailed Message Content"
              placeholder="Enter detailed announcements, next steps, or schedule updates..."
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              rows={4}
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
        </div>
      </div>

      {/* Section 3: Admin & Judge Role Management */}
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
