import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  RefreshCw, FileSpreadsheet, Eye, ChevronLeft, ChevronRight,
  Users, RotateCcw, Calendar, CheckSquare, X,
  Download, Clock
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Badge } from '../../components/ui/Badge';
import { Table, type Column } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import { logger } from '../../lib/logger';
import { sanitizeCsvCell } from '../../lib/validation';
import { EVENT_CONFIG } from '../../config/event.config';
import type { Team, TeamMember, EurekaVerification, ApplicationStatus, VerificationStatus } from '../../lib/database.types';
import './AdminRegistrations.css';

interface EnrichedTeam extends Team {
  leader?: TeamMember;
  eureka?: EurekaVerification;
  [key: string]: unknown;
}

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'verification_pending', label: 'Verification Pending' },
  { value: 'verified', label: 'Verified (Eureka)' },
  { value: 'eligible', label: 'Eligible for Pitch' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'shortlisted', label: 'Shortlisted for Pitch' },
  { value: 'not_shortlisted', label: 'Not Shortlisted' },
  { value: 'ineligible', label: 'Ineligible' },
  { value: 'pitch_completed', label: 'Pitch Completed' },
  { value: 'finalist', label: 'Finalist' },
  { value: 'winner', label: 'Winner' },
];

const DOMAIN_FILTER_OPTIONS = [
  { value: 'all', label: 'All Domains' },
  ...EVENT_CONFIG.DOMAINS,
];

const STAGE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Stages' },
  ...EVENT_CONFIG.STAGES,
];

const PAGE_SIZE = 15;

export const AdminRegistrations: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<EnrichedTeam[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [domainFilter, setDomainFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Selection states
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);

  // Bulk Status Modal
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchTargetStatus, setBatchTargetStatus] = useState<ApplicationStatus>('shortlisted');
  const [batchUpdating, setBatchUpdating] = useState(false);

  // Bulk Eureka Modal
  const [eurekaModalOpen, setEurekaModalOpen] = useState(false);
  const [eurekaTargetStatus, setEurekaTargetStatus] = useState<VerificationStatus>('verified');
  const [eurekaNotes, setEurekaNotes] = useState('Verified via Admin Batch Operation');
  const [eurekaUpdating, setEurekaUpdating] = useState(false);

  // Bulk Auto-Scheduler Modal
  const [schedulerModalOpen, setSchedulerModalOpen] = useState(false);
  const [schedulerStartTime, setSchedulerStartTime] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 30, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [slotDurationMins, setSlotDurationMins] = useState(5);
  const [bufferMins, setBufferMins] = useState(2);
  const [venue, setVenue] = useState('Auditorium Main Stage A');
  const [scheduling, setScheduling] = useState(false);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const { data: teamsData, error: teamsError } = await supabase
        .from('teams')
        .select('*')
        .order('created_at', { ascending: false });

      if (teamsError) throw teamsError;

      if (!teamsData) {
        setTeams([]);
        return;
      }

      // Fetch leaders and verifications in parallel
      const [
        { data: membersData },
        { data: eurekaData },
      ] = await Promise.all([
        supabase.from('team_members').select('*').eq('is_leader', true),
        supabase.from('eureka_verifications').select('*'),
      ]);

      const leaderMap = new Map<string, TeamMember>();
      membersData?.forEach((m: any) => leaderMap.set(m.team_id, m as TeamMember));

      const eurekaMap = new Map<string, EurekaVerification>();
      eurekaData?.forEach((e: any) => eurekaMap.set(e.team_id, e as EurekaVerification));

      const enriched: EnrichedTeam[] = (teamsData as any[]).map(t => ({
        ...t,
        leader: leaderMap.get(t.id),
        eureka: eurekaMap.get(t.id),
      }));

      setTeams(enriched);
    } catch (err) {
      logger.error('Error fetching registrations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  // Filtered & searched data
  const filteredTeams = useMemo(() => {
    return teams.filter(t => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = t.team_name?.toLowerCase().includes(q);
        const matchReg = t.registration_id?.toLowerCase().includes(q);
        const matchLeader = t.leader?.full_name?.toLowerCase().includes(q);
        const matchEmail = t.leader?.email?.toLowerCase().includes(q);
        const matchEureka = t.eureka?.eureka_team_id?.toLowerCase().includes(q);
        if (!matchName && !matchReg && !matchLeader && !matchEmail && !matchEureka) {
          return false;
        }
      }

      // Status filter
      if (statusFilter !== 'all') {
        if (statusFilter === 'verification_pending') {
          if (t.eureka?.verification_status !== 'pending' && t.application_status !== 'verification_pending') {
            return false;
          }
        } else if (t.application_status !== statusFilter) {
          return false;
        }
      }

      // Domain filter
      if (domainFilter !== 'all' && t.startup_domain !== domainFilter) {
        return false;
      }

      // Stage filter
      if (stageFilter !== 'all' && t.startup_stage !== stageFilter) {
        return false;
      }

      return true;
    });
  }, [teams, searchQuery, statusFilter, domainFilter, stageFilter]);

  // Reset to page 1 on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, domainFilter, stageFilter]);

  // Paginated Sliced Data
  const totalPages = Math.max(1, Math.ceil(filteredTeams.length / PAGE_SIZE));
  const paginatedTeams = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredTeams.slice(start, start + PAGE_SIZE);
  }, [filteredTeams, currentPage]);

  // Checkbox selection handlers
  const isAllCurrentPageSelected = paginatedTeams.length > 0 && paginatedTeams.every(t => selectedTeamIds.includes(t.id));

  const handleToggleSelectAllPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const pageIds = paginatedTeams.map(t => t.id);
      setSelectedTeamIds(prev => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageIds = new Set(paginatedTeams.map(t => t.id));
      setSelectedTeamIds(prev => prev.filter(id => !pageIds.has(id)));
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedTeamIds(filteredTeams.map(t => t.id));
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedTeamIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setDomainFilter('all');
    setStageFilter('all');
  };

  const isFiltered = searchQuery !== '' || statusFilter !== 'all' || domainFilter !== 'all' || stageFilter !== 'all';

  // Selected Teams list for preview
  const selectedTeamsList = useMemo(() => {
    const map = new Map(teams.map(t => [t.id, t]));
    return selectedTeamIds.map(id => map.get(id)).filter(Boolean) as EnrichedTeam[];
  }, [teams, selectedTeamIds]);

  // 1. Bulk Status Update
  const handleBatchUpdateStatus = async () => {
    if (selectedTeamIds.length === 0) return;
    setBatchUpdating(true);

    try {
      const { error } = await supabase
        .from('teams')
        .update({ application_status: batchTargetStatus })
        .in('id', selectedTeamIds);

      if (error) throw error;

      setTeams(prev => prev.map(t =>
        selectedTeamIds.includes(t.id) ? { ...t, application_status: batchTargetStatus } : t
      ));

      setSelectedTeamIds([]);
      setBatchModalOpen(false);
      logger.track('admin_batch_status_update', { count: selectedTeamIds.length, targetStatus: batchTargetStatus });
    } catch (err) {
      logger.error('Error applying batch status update:', err);
      alert('Failed to apply batch update. Please try again.');
    } finally {
      setBatchUpdating(false);
    }
  };

  // 2. Bulk Eureka Verification
  const handleBatchUpdateEureka = async () => {
    if (selectedTeamIds.length === 0) return;
    setEurekaUpdating(true);

    try {
      const { error } = await supabase
        .from('eureka_verifications')
        .update({
          verification_status: eurekaTargetStatus,
          verification_notes: eurekaNotes,
        })
        .in('team_id', selectedTeamIds);

      if (error) throw error;

      setTeams(prev => prev.map(t =>
        selectedTeamIds.includes(t.id) && t.eureka
          ? { ...t, eureka: { ...t.eureka, verification_status: eurekaTargetStatus, verification_notes: eurekaNotes } }
          : t
      ));

      setSelectedTeamIds([]);
      setEurekaModalOpen(false);
      logger.track('admin_batch_eureka_verification', { count: selectedTeamIds.length, status: eurekaTargetStatus });
    } catch (err) {
      logger.error('Error applying bulk Eureka verification:', err);
      alert('Failed to apply bulk verification. Please try again.');
    } finally {
      setEurekaUpdating(false);
    }
  };

  // 3. Automated Sequential Bulk Pitch Scheduler
  const calculatedSchedule = useMemo(() => {
    if (!schedulerStartTime || selectedTeamsList.length === 0) return [];
    const baseTime = new Date(schedulerStartTime).getTime();
    const intervalMs = (Number(slotDurationMins) + Number(bufferMins)) * 60 * 1000;
    const durationMs = Number(slotDurationMins) * 60 * 1000;

    return selectedTeamsList.map((t, idx) => {
      const startMs = baseTime + (idx * intervalMs);
      const endMs = startMs + durationMs;
      return {
        team: t,
        startTime: new Date(startMs).toISOString(),
        endTime: new Date(endMs).toISOString(),
        startLabel: new Date(startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        endLabel: new Date(endMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dateLabel: new Date(startMs).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
      };
    });
  }, [selectedTeamsList, schedulerStartTime, slotDurationMins, bufferMins]);

  const handleExecuteBulkScheduling = async () => {
    if (calculatedSchedule.length === 0) return;
    setScheduling(true);

    try {
      for (const slot of calculatedSchedule) {
        const payload = {
          team_id: slot.team.id,
          event_id: slot.team.event_id,
          start_time: slot.startTime,
          venue: venue.trim() || 'Auditorium Main Stage',
          status: 'scheduled' as const,
        };

        // Check if pitch slot already exists for this team
        const { data: existingSlot } = await supabase
          .from('pitch_slots')
          .select('id')
          .eq('team_id', slot.team.id)
          .maybeSingle();

        if (existingSlot?.id) {
          await supabase.from('pitch_slots').update(payload).eq('id', existingSlot.id);
        } else {
          await supabase.from('pitch_slots').insert(payload);
        }

        // Automatically ensure application status is marked as shortlisted
        await supabase
          .from('teams')
          .update({ application_status: 'shortlisted' })
          .eq('id', slot.team.id);
      }

      await fetchRegistrations();
      setSelectedTeamIds([]);
      setSchedulerModalOpen(false);
      logger.track('admin_bulk_pitch_slots_scheduled', { count: calculatedSchedule.length, venue });
    } catch (err) {
      logger.error('Error auto-scheduling pitch slots:', err);
      alert('Failed to complete auto-scheduling.');
    } finally {
      setScheduling(false);
    }
  };

  // 4. Bulk Export Selected Teams
  const handleExportSelected = async (format: 'xlsx' | 'csv') => {
    if (selectedTeamsList.length === 0) return;

    try {
      const XLSX = await import('xlsx');
      const outputData = selectedTeamsList.map(t => ({
        'Registration ID': sanitizeCsvCell(t.registration_id || 'DRAFT'),
        'Team Name': sanitizeCsvCell(t.team_name),
        'Application Status': sanitizeCsvCell(t.application_status),
        'Domain': sanitizeCsvCell(t.startup_domain),
        'Stage': sanitizeCsvCell(t.startup_stage),
        'Leader Name': sanitizeCsvCell(t.leader?.full_name || ''),
        'Leader Email': sanitizeCsvCell(t.leader?.email || ''),
        'Leader Phone': sanitizeCsvCell(t.leader?.phone || ''),
        'Leader College': sanitizeCsvCell(t.leader?.college || ''),
        'Eureka Team ID': sanitizeCsvCell(t.eureka?.eureka_team_id || ''),
        'Eureka Status': sanitizeCsvCell(t.eureka?.verification_status || ''),
        'Submitted At': sanitizeCsvCell(t.submitted_at || ''),
      }));

      const worksheet = XLSX.utils.json_to_sheet(outputData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'SELECTED_TEAMS');

      const todayStr = new Date().toISOString().split('T')[0];
      const filename = `risexeureka-selected-teams-${todayStr}.${format}`;
      XLSX.writeFile(workbook, filename, { bookType: format === 'csv' ? 'csv' : 'xlsx' });
      logger.track('admin_selected_teams_exported', { count: outputData.length, format });
    } catch (err) {
      logger.error('Error exporting selected teams:', err);
      alert('Failed to export selected teams.');
    }
  };

  // Table Columns
  const tableColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'select',
      header: (
        <div className="table-checkbox-cell" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            className="table-checkbox-input"
            checked={isAllCurrentPageSelected}
            onChange={handleToggleSelectAllPage}
            aria-label="Select all rows on current page"
          />
        </div>
      ),
      preventRowClick: true,
      onCellClick: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        handleToggleSelectOne(t.id);
      },
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        return (
          <div className="table-checkbox-cell" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              className="table-checkbox-input"
              checked={selectedTeamIds.includes(t.id)}
              onChange={() => handleToggleSelectOne(t.id)}
              aria-label={`Select team ${t.team_name}`}
            />
          </div>
        );
      },
      width: '48px',
    },
    {
      key: 'registration_id',
      header: 'Reg ID',
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        return (
          <span className={`table-reg-id ${!t.registration_id ? 'table-reg-id--draft' : ''}`}>
            {t.registration_id || 'DRAFT'}
          </span>
        );
      },
      width: '125px',
    },
    {
      key: 'team_name',
      header: 'Team & Startup',
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        return (
          <div className="table-team-cell">
            <span className="table-team-name" title={t.team_name}>{t.team_name}</span>
            <span className="table-team-sub">
              {t.startup_domain?.replace('_', ' ')} • {t.startup_stage}
            </span>
          </div>
        );
      },
    },
    {
      key: 'leader',
      header: 'Leader Details',
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        return (
          <div className="table-leader-cell">
            <span className="table-leader-name">{t.leader?.full_name || 'N/A'}</span>
            <span className="table-leader-email" title={t.leader?.email || ''}>
              {t.leader?.email || ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'eureka',
      header: 'Eureka! Verification',
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        const verStatus = t.eureka?.verification_status || 'pending';
        return (
          <div className="table-eureka-cell">
            <Badge
              variant={verStatus === 'verified' ? 'success' : verStatus === 'failed' ? 'critical' : 'warning'}
            >
              {verStatus === 'verified' ? 'NEC Verified' : verStatus === 'failed' ? 'Failed' : 'Pending'}
            </Badge>
            {t.eureka?.eureka_team_id && (
              <span className="table-eureka-id">
                ID: {t.eureka.eureka_team_id}
              </span>
            )}
          </div>
        );
      },
      width: '160px',
    },
    {
      key: 'application_status',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        return <StatusBadge status={t.application_status as ApplicationStatus} />;
      },
      width: '140px',
    },
    {
      key: 'actions',
      header: '',
      preventRowClick: true,
      render: (row: Record<string, unknown>) => {
        const t = row as unknown as EnrichedTeam;
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/admin/registrations/${t.id}`);
            }}
          >
            <Eye size={14} />
            <span>Manage</span>
          </Button>
        );
      },
      width: '110px',
    },
  ];

  return (
    <div className="admin-registrations-container">
      {/* Header */}
      <div className="admin-page-header">
        <div className="admin-page-header__content">
          <div className="admin-page-header__badge">
            <Users size={15} />
            <span>Candidate Lifecycle Directory</span>
          </div>
          <h1 className="admin-page-header__title">Applications & Registrations</h1>
          <p className="admin-page-header__subtitle">
            Manage team dossiers, bulk status transitions, automated pitch slot scheduling, and Eureka! verification.
          </p>
        </div>

        <div className="admin-page-header__actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchRegistrations}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/admin/export')}
          >
            <FileSpreadsheet size={14} />
            <span>Export Master Data</span>
          </Button>
        </div>
      </div>

      {/* Filter Controls Card */}
      <div className="registrations-filter-card">
        <div className="registrations-filter-row">
          <div className="search-input-wrap">
            <Input
              placeholder="Search team, reg ID, Eureka ID, leader name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="select-filters-wrap">
            <Select
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            />
            <Select
              options={DOMAIN_FILTER_OPTIONS}
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
            />
            <Select
              options={STAGE_FILTER_OPTIONS}
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
            />
            {isFiltered && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </Button>
            )}
          </div>
        </div>

        {/* Seamless Floating Bulk Action Bar */}
        {selectedTeamIds.length > 0 && (
          <div className="bulk-actions-floating-bar">
            <div className="bulk-actions-info">
              <span className="bulk-actions-count-pill">
                <CheckSquare size={14} />
                {selectedTeamIds.length} candidate(s) selected
              </span>

              {selectedTeamIds.length < filteredTeams.length && (
                <button
                  type="button"
                  className="bulk-actions-select-all-btn"
                  onClick={handleSelectAllFiltered}
                >
                  Select all {filteredTeams.length} candidates in view
                </button>
              )}
            </div>

            <div className="bulk-actions-buttons-group">
              {/* Action 1: Bulk Status Change */}
              <Button
                variant="primary"
                size="sm"
                className="bulk-btn-light"
                onClick={() => setBatchModalOpen(true)}
              >
                <span>Change Status</span>
              </Button>

              {/* Action 2: Auto-Schedule Pitch Slots */}
              <Button
                variant="primary"
                size="sm"
                className="bulk-btn-light"
                onClick={() => setSchedulerModalOpen(true)}
              >
                <Calendar size={14} />
                <span>Auto-Schedule Pitch Slots</span>
              </Button>

              {/* Action 3: Bulk Eureka Reconcile */}
              <Button
                variant="ghost"
                size="sm"
                className="bulk-btn-outline"
                onClick={() => setEurekaModalOpen(true)}
              >
                <span>Verify Eureka</span>
              </Button>

              {/* Action 4: Export Selected */}
              <Button
                variant="ghost"
                size="sm"
                className="bulk-btn-outline"
                onClick={() => handleExportSelected('xlsx')}
              >
                <Download size={14} />
                <span>Export Selected</span>
              </Button>

              {/* Deselect All */}
              <Button
                variant="ghost"
                size="sm"
                className="bulk-btn-outline"
                onClick={() => setSelectedTeamIds([])}
              >
                <X size={14} />
                <span>Deselect All</span>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Registrations Table */}
      <div className="registrations-table-container">
        <Table
          columns={tableColumns}
          data={paginatedTeams as unknown as Record<string, unknown>[]}
          keyExtractor={(row) => (row as unknown as EnrichedTeam).id}
          onRowClick={(row) => navigate(`/admin/registrations/${(row as unknown as EnrichedTeam).id}`)}
          loading={loading}
          emptyMessage="No applications match the current filter criteria."
        />

        {/* Pagination Controls */}
        {filteredTeams.length > 0 && (
          <div className="registrations-pagination">
            <span className="registrations-pagination__summary">
              Showing <strong>{((currentPage - 1) * PAGE_SIZE) + 1}</strong> – <strong>{Math.min(currentPage * PAGE_SIZE, filteredTeams.length)}</strong> of <strong>{filteredTeams.length}</strong> teams
            </span>

            <div className="registrations-pagination__actions">
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              >
                <ChevronLeft size={14} />
                <span>Previous</span>
              </Button>
              <span style={{ fontSize: '13px', fontWeight: 700, padding: '0 8px', color: 'var(--color-ink-deep)' }}>
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal 1: Bulk Application Status Change */}
      <Modal
        isOpen={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title="Batch Update Application Status"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-charcoal)', margin: 0 }}>
            You are updating the lifecycle status for <strong>{selectedTeamIds.length}</strong> candidate team(s).
          </p>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 700, display: 'block', marginBottom: '6px', color: 'var(--color-ink-deep)' }}>
              Select New Target Status:
            </label>
            <Select
              options={STATUS_FILTER_OPTIONS.filter(o => o.value !== 'all')}
              value={batchTargetStatus}
              onChange={(e) => setBatchTargetStatus(e.target.value as ApplicationStatus)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <Button variant="ghost" size="sm" onClick={() => setBatchModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={batchUpdating}
              onClick={handleBatchUpdateStatus}
            >
              Apply Status Update
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal 2: Bulk Eureka Verification */}
      <Modal
        isOpen={eurekaModalOpen}
        onClose={() => setEurekaModalOpen(false)}
        title="Batch Eureka! Referral Verification"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-charcoal)', margin: 0 }}>
            Reconcile Eureka! referral codes for <strong>{selectedTeamIds.length}</strong> selected candidate(s).
          </p>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 700, display: 'block', marginBottom: '6px', color: 'var(--color-ink-deep)' }}>
              Verification Outcome:
            </label>
            <Select
              options={[
                { value: 'verified', label: 'NEC Verified (Registered with NEC2685106)' },
                { value: 'failed', label: 'Verification Failed (Missing / Invalid Code)' },
                { value: 'pending', label: 'Pending Verification' },
              ]}
              value={eurekaTargetStatus}
              onChange={(e) => setEurekaTargetStatus(e.target.value as VerificationStatus)}
            />
          </div>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 700, display: 'block', marginBottom: '6px', color: 'var(--color-ink-deep)' }}>
              Audit Note:
            </label>
            <Input
              value={eurekaNotes}
              onChange={(e) => setEurekaNotes(e.target.value)}
              placeholder="e.g. Verified on E-Cell IIT Bombay portal"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <Button variant="ghost" size="sm" onClick={() => setEurekaModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={eurekaUpdating}
              onClick={handleBatchUpdateEureka}
            >
              Confirm Bulk Verification
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal 3: Automated Bulk Pitch Slot Scheduler */}
      <Modal
        isOpen={schedulerModalOpen}
        onClose={() => setSchedulerModalOpen(false)}
        title="Automated Sequential Pitch Slot Scheduler"
      >
        <div className="scheduler-modal-body">
          <p style={{ fontSize: '13px', color: 'var(--color-steel)', margin: 0 }}>
            Automatically calculate and assign consecutive pitch windows for all <strong>{selectedTeamsList.length}</strong> selected teams without manual data entry.
          </p>

          <div className="scheduler-config-grid">
            <Input
              label="First Pitch Start Date & Time"
              type="datetime-local"
              value={schedulerStartTime}
              onChange={(e) => setSchedulerStartTime(e.target.value)}
            />

            <Input
              label="Auditorium / Stage Venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Main Auditorium Stage A"
            />

            <Input
              label="Slot Duration (Minutes)"
              type="number"
              min="1"
              max="60"
              value={String(slotDurationMins)}
              onChange={(e) => setSlotDurationMins(Number(e.target.value))}
              helperText="Pitch (2m) + Q&A (3m)"
            />

            <Input
              label="Buffer / Break Between Teams (Minutes)"
              type="number"
              min="0"
              max="30"
              value={String(bufferMins)}
              onChange={(e) => setBufferMins(Number(e.target.value))}
              helperText="Transition buffer time"
            />
          </div>

          {/* Generated Sequential Schedule Preview */}
          <div className="scheduler-preview-box">
            <div className="scheduler-preview-header">
              <span>Auto-Generated Pitch Timeline Preview</span>
              <span>{calculatedSchedule.length} Slots</span>
            </div>

            {calculatedSchedule.map((slot, index) => (
              <div key={slot.team.id} className="scheduler-slot-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 800, color: 'var(--color-steel)', fontSize: '11px', width: '20px' }}>
                    #{index + 1}
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--color-ink-deep)' }}>
                    {slot.team.team_name}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={13} color="var(--color-steel)" />
                  <span className="scheduler-slot-time">
                    {slot.startLabel} – {slot.endLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <Button variant="ghost" size="sm" onClick={() => setSchedulerModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={scheduling}
              onClick={handleExecuteBulkScheduling}
            >
              <Calendar size={14} />
              <span>Confirm & Assign All {calculatedSchedule.length} Pitch Slots</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminRegistrations;
