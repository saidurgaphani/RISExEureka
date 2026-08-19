import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings, Save, Megaphone, Check, ArrowLeft,
  Users, UserCheck, Shield, Search, AlertCircle
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Badge } from '../../components/ui/Badge';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Event, User as AppUser, UserRole } from '../../lib/database.types';
import './AdminSettings.css';

export const AdminSettings: React.FC = () => {
  const navigate = useNavigate();
  const { appUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [event, setEvent] = useState<Event | null>(null);

  // Form states
  const [name, setName] = useState('RISExEureka!');
  const [deadline, setDeadline] = useState('2026-08-20T23:59');
  const [requiredNecId, setRequiredNecId] = useState('NEC2685106');
  const [maxTeamSize, setMaxTeamSize] = useState(3);
  const [pitchDuration, setPitchDuration] = useState(2);
  const [qaDuration, setQaDuration] = useState(3);
  const [minShortlistTarget, setMinShortlistTarget] = useState(20);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [venue, setVenue] = useState('Campus Auditorium');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annSuccess, setAnnSuccess] = useState(false);

  // User Management state
  const [usersList, setUsersList] = useState<AppUser[]>([]);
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
          setVenue(d.venue || 'Campus Auditorium');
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
      setTimeout(() => setSavedSuccess(false), 3000);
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
      setTimeout(() => setAnnSuccess(false), 3000);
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
        setRoleErrorMsg(`User with email "${cleanEmail}" was not found. Have they registered/signed up yet?`);
      } else {
        setRoleSuccessMsg(`Successfully granted "${role.toUpperCase()}" role to ${cleanEmail}!`);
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

  const filteredUsers = usersList.filter(u =>
    u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.full_name && u.full_name.toLowerCase().includes(userSearch.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="admin-settings-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748b' }}>
        <p>Loading settings & user directory...</p>
      </div>
    );
  }

  return (
    <div className="admin-settings-page">
      <div className="container">
        <div className="admin-header">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate('/admin')}
              icon={<ArrowLeft size={16} />}
              style={{ marginBottom: 'var(--spacing-md)' }}
            >
              Back to Dashboard
            </Button>
            <span className="admin-badge">Configuration & Roles</span>
            <h1 className="admin-title">System Settings & Role Management</h1>
            <p className="admin-subtitle">
              Manage administrator permissions, event rules, deadlines, and live announcements.
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="settings-alert settings-alert--success animate-fade-in-up">
            <Check size={18} /> Settings updated and persisted to database successfully.
          </div>
        )}

        <div className="settings-grid">
          {/* Column 1: Event Configuration */}
          <form onSubmit={handleSaveSettings} className="settings-form">
            <Card variant="feature">
              <h2 className="settings-section-title">
                <Settings size={20} className="text-primary" />
                Event Rules & Constraints
              </h2>

              <div className="settings-fields-stack">
                <Input
                  label="Event Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />

                <Input
                  label="Registration Deadline (IST)"
                  type="datetime-local"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  helperText="Participants cannot submit new applications past this time"
                  required
                />

                <Input
                  label="Mandatory Eureka! Referral Code"
                  value={requiredNecId}
                  onChange={(e) => setRequiredNecId(e.target.value)}
                  helperText="Default code: NEC2685106"
                  required
                />

                <div className="settings-row">
                  <Input
                    label="Max Team Size (Incl. Leader)"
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
                    helperText="Target finalists for pitch day"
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
                    label="Q&A Duration (Minutes)"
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

                {/* Results published toggle */}
                <div className="settings-toggle-box">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={resultsPublished}
                      onChange={(e) => setResultsPublished(e.target.checked)}
                    />
                    <div>
                      <strong>Publish Competition Results & Jury Feedback</strong>
                      <p>When enabled, final scores and jury feedback become visible on participant dashboards.</p>
                    </div>
                  </label>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  loading={saving}
                  icon={<Save size={16} />}
                >
                  Save Configuration
                </Button>
              </div>
            </Card>
          </form>

          {/* Column 2: Announcement Broadcaster & Quick Stats */}
          <div className="settings-announcements-col">
            <Card variant="feature">
              <h2 className="settings-section-title">
                <Megaphone size={20} className="text-attention" />
                Broadcast Live Announcement
              </h2>
              <p className="settings-section-desc">
                Publish a high-priority banner and notification to all participant dashboards.
              </p>

              {annSuccess && (
                <div className="settings-alert settings-alert--success animate-fade-in-up" style={{ marginBottom: 'var(--spacing-md)' }}>
                  <Check size={16} /> Broadcast posted successfully!
                </div>
              )}

              <form onSubmit={handlePostAnnouncement} className="settings-fields-stack">
                <Input
                  label="Announcement Headline"
                  placeholder="e.g. Shortlist Announced! Pitch slots available"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  required
                />

                <Textarea
                  label="Message Content"
                  placeholder="Enter detailed announcement body for participants..."
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  rows={5}
                  required
                />

                <Button
                  type="submit"
                  variant="buy-cta"
                  loading={postingAnn}
                  icon={<Megaphone size={16} />}
                >
                  Publish Announcement
                </Button>
              </form>
            </Card>
          </div>
        </div>

        {/* Section 3: Admin & Staff Role Management */}
        <div className="admin-role-manager" style={{ marginTop: '32px' }}>
          <Card variant="feature">
            <div className="role-manager-header">
              <div>
                <h2 className="settings-section-title" style={{ border: 'none', marginBottom: '4px' }}>
                  <Shield size={22} className="text-primary" />
                  Admin & User Role Management
                </h2>
                <p className="settings-section-desc" style={{ marginBottom: 0 }}>
                  Grant or revoke Administrator (`admin`) and Evaluator (`judge`) privileges to registered emails.
                </p>
              </div>
            </div>

            {roleSuccessMsg && (
              <div className="settings-alert settings-alert--success animate-fade-in-up" style={{ marginTop: '16px' }}>
                <Check size={16} /> {roleSuccessMsg}
              </div>
            )}

            {roleErrorMsg && (
              <div className="settings-alert" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', marginTop: '16px' }}>
                <AlertCircle size={16} /> {roleErrorMsg}
              </div>
            )}

            {/* Grant Role Form */}
            <div className="role-grant-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', margin: '20px 0' }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', margin: '0 0 12px' }}>
                Grant Role to an Email Address
              </h3>
              <div className="role-grant-row" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: '1 1 260px' }}>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                    User Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="user@example.com"
                    value={targetEmail}
                    onChange={(e) => setTargetEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.875rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div style={{ width: '180px' }}>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                    Assign Role
                  </label>
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value as UserRole)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.875rem',
                      background: '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="admin">Administrator (Full Access)</option>
                    <option value="judge">Judge / Evaluator</option>
                    <option value="participant">Participant (Standard)</option>
                  </select>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  onClick={() => handleAssignRole(targetEmail, targetRole)}
                  loading={updatingRole}
                  icon={<UserCheck size={16} />}
                >
                  Apply Role
                </Button>
              </div>
            </div>

            {/* User Directory Table */}
            <div className="users-table-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Users size={16} />
                  Registered Users Directory ({filteredUsers.length})
                </h3>

                <div style={{ position: 'relative', width: '240px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search by email / name..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '7px 10px 7px 30px',
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      fontSize: '0.8125rem',
                    }}
                  />
                </div>
              </div>

              <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      <th style={{ padding: '10px 16px' }}>User / Email</th>
                      <th style={{ padding: '10px 16px' }}>Full Name</th>
                      <th style={{ padding: '10px 16px' }}>Current Role</th>
                      <th style={{ padding: '10px 16px', textAlign: 'right' }}>Quick Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                          No users matching search query.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>
                            {u.email}
                          </td>
                          <td style={{ padding: '12px 16px', color: '#64748b' }}>
                            {u.full_name || '—'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {u.role === 'admin' && <Badge variant="success">ADMIN</Badge>}
                            {u.role === 'judge' && <Badge variant="warning">JUDGE</Badge>}
                            {u.role === 'participant' && <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>PARTICIPANT</span>}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <select
                              value={u.role}
                              onChange={(e) => handleAssignRole(u.email, e.target.value as UserRole)}
                              style={{
                                padding: '4px 8px',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.75rem',
                                background: '#ffffff',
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
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
