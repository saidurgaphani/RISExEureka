import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  RefreshCw, FileSpreadsheet, Eye
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Badge } from '../../components/ui/Badge';
import { Table } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import type { Team, TeamMember, EurekaVerification, ApplicationStatus } from '../../lib/database.types';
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

const DOMAIN_FILTER_OPTIONS = [
  { value: 'all', label: 'All Domains' },
  { value: 'ai_ml', label: 'AI / ML' },
  { value: 'fintech', label: 'FinTech' },
  { value: 'healthtech', label: 'HealthTech' },
  { value: 'edtech', label: 'EdTech' },
  { value: 'agritech', label: 'AgriTech' },
  { value: 'sustainability', label: 'Sustainability' },
  { value: 'ecommerce', label: 'E-Commerce' },
  { value: 'saas', label: 'SaaS' },
  { value: 'social_impact', label: 'Social Impact' },
  { value: 'other', label: 'Other' },
];

const STAGE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Stages' },
  { value: 'idea', label: 'Idea' },
  { value: 'prototype', label: 'Prototype' },
  { value: 'mvp', label: 'MVP' },
  { value: 'early_revenue', label: 'Early Revenue' },
  { value: 'growth', label: 'Growth' },
];

export const AdminRegistrations: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<EnrichedTeam[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [domainFilter, setDomainFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');

  // Selected for batch operations
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchTargetStatus, setBatchTargetStatus] = useState<ApplicationStatus>('shortlisted');
  const [batchUpdating, setBatchUpdating] = useState(false);

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const { data: teamsData } = await supabase
        .from('teams')
        .select('*')
        .order('created_at', { ascending: false });

      if (!teamsData) {
        setTeams([]);
        return;
      }

      // Fetch leaders and verifications
      const { data: membersData } = await supabase
        .from('team_members')
        .select('*')
        .eq('is_leader', true);

      const { data: eurekaData } = await supabase
        .from('eureka_verifications')
        .select('*');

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
      console.error('Error fetching registrations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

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

      // Status
      if (statusFilter !== 'all') {
        if (statusFilter === 'verification_pending') {
          if (t.eureka?.verification_status !== 'pending' && t.application_status !== 'verification_pending') return false;
        } else if (t.application_status !== statusFilter) {
          return false;
        }
      }

      // Domain
      if (domainFilter !== 'all' && t.startup_domain !== domainFilter) {
        return false;
      }

      // Stage
      if (stageFilter !== 'all' && t.startup_stage !== stageFilter) {
        return false;
      }

      return true;
    });
  }, [teams, searchQuery, statusFilter, domainFilter, stageFilter]);

  const toggleSelectTeam = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedTeamIds(prev =>
      prev.includes(id) ? prev.filter(tid => tid !== id) : [...prev, id]
    );
  };

  const handleBatchUpdate = async () => {
    if (selectedTeamIds.length === 0) return;
    setBatchUpdating(true);

    try {
      const { error } = await supabase
        .from('teams')
        .update({ application_status: batchTargetStatus })
        .in('id', selectedTeamIds);

      if (error) throw error;

      // Update local state
      setTeams(prev => prev.map(t =>
        selectedTeamIds.includes(t.id) ? { ...t, application_status: batchTargetStatus } : t
      ));

      setBatchModalOpen(false);
      setSelectedTeamIds([]);
    } catch (err) {
      console.error('Batch status update failed:', err);
    } finally {
      setBatchUpdating(false);
    }
  };

  const tableColumns = [
    {
      key: 'select',
      header: '',
      width: '40px',
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return (
          <input
            type="checkbox"
            checked={selectedTeamIds.includes(item.id)}
            onClick={(e) => toggleSelectTeam(item.id, e)}
            onChange={() => {}}
            aria-label={`Select ${item.team_name}`}
          />
        );
      },
    },
    {
      key: 'registration_id',
      header: 'Reg ID',
      width: '140px',
      sortable: true,
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return <span className="table-reg-id">{item.registration_id || 'DRAFT'}</span>;
      },
    },
    {
      key: 'team_name',
      header: 'Team Name',
      sortable: true,
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return (
          <div className="table-team-cell">
            <span className="table-team-name">{item.team_name}</span>
            <span className="table-team-sub">
              {item.startup_stage?.toUpperCase()} • {item.startup_domain?.replace('_', ' ')}
            </span>
          </div>
        );
      },
    },
    {
      key: 'leader',
      header: 'Team Leader',
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return (
          <div className="table-leader-cell">
            <span>{item.leader?.full_name || '—'}</span>
            <span className="table-leader-email">{item.leader?.email}</span>
          </div>
        );
      },
    },
    {
      key: 'eureka',
      header: 'Eureka! ID',
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return (
          <div>
            {item.eureka?.eureka_team_id ? (
              <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                {item.eureka.eureka_team_id}
              </span>
            ) : (
              <Badge variant="warning">Pending</Badge>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return <StatusBadge status={item.application_status} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      width: '100px',
      render: (row: Record<string, unknown>) => {
        const item = row as unknown as EnrichedTeam;
        return (
          <Button
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/admin/registrations/${item.id}`);
            }}
            icon={<Eye size={14} />}
          >
            View
          </Button>
        );
      },
    },
  ];

  return (
    <div className="admin-registrations-page">
      <div className="container">
        {/* Top Header */}
        <div className="admin-header">
          <div>
            <span className="admin-badge">Management</span>
            <h1 className="admin-title">Team Registrations</h1>
            <p className="admin-subtitle">
              Browse, search, verify Eureka! codes, and shortlist teams ({filteredTeams.length} total)
            </p>
          </div>
          <div className="admin-header__actions">
            <Button
              variant="ghost"
              onClick={fetchRegistrations}
              icon={<RefreshCw size={16} />}
              loading={loading}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate('/admin/export')}
              icon={<FileSpreadsheet size={16} />}
            >
              Export
            </Button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <Card variant="default" className="filters-card">
          <div className="filters-grid">
            <div className="filters-search">
              <Input
                placeholder="Search by team, leader, email, Reg ID, or Eureka ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="filters-selects">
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
            </div>
          </div>

          {/* Batch Actions Bar (when teams selected) */}
          {selectedTeamIds.length > 0 && (
            <div className="batch-actions-bar animate-fade-in-up">
              <span className="batch-actions-count">
                <strong>{selectedTeamIds.length}</strong> team(s) selected
              </span>
              <div className="batch-buttons">
                <Button
                  variant="primary"
                  onClick={() => setBatchModalOpen(true)}
                >
                  Change Status for Selected
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setSelectedTeamIds([])}
                >
                  Deselect All
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Registrations Table */}
        <div className="registrations-table-container">
          <Table
            columns={tableColumns}
            data={filteredTeams as unknown as Record<string, unknown>[]}
            keyExtractor={(row) => (row as unknown as EnrichedTeam).id}
            onRowClick={(row) => navigate(`/admin/registrations/${(row as unknown as EnrichedTeam).id}`)}
            loading={loading}
            emptyMessage="No applications match the current filter criteria."
          />
        </div>
      </div>

      {/* Batch Status Change Modal */}
      <Modal
        isOpen={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title="Batch Update Application Status"
        size="md"
        actions={
          <>
            <Button variant="ghost" onClick={() => setBatchModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleBatchUpdate}
              loading={batchUpdating}
            >
              Apply Status Update
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
          <p style={{ color: 'var(--color-charcoal)', fontSize: 'var(--font-size-body-md)' }}>
            Update the application status for <strong>{selectedTeamIds.length}</strong> selected team(s):
          </p>

          <Select
            label="Target Application Status"
            options={STATUS_FILTER_OPTIONS.filter(o => o.value !== 'all')}
            value={batchTargetStatus}
            onChange={(e) => setBatchTargetStatus(e.target.value as ApplicationStatus)}
          />

          <div className="info-box">
            <p>
              Status changes will trigger notification events and update participant dashboards automatically.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
