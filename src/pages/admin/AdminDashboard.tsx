import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Award, FileSpreadsheet, ArrowRight, ShieldCheck,
  TrendingUp, Layers, RefreshCw, CheckCircle2, Presentation,
  Settings, UserCheck, ChevronRight
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { logger } from '../../lib/logger';
import { EVENT_CONFIG } from '../../config/event.config';
import type { Team, EurekaVerification } from '../../lib/database.types';
import './AdminDashboard.css';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<Team[]>([]);
  const [verifications, setVerifications] = useState<EurekaVerification[]>([]);
  const [pitchDecksCount, setPitchDecksCount] = useState(0);
  const [pitchSlotsAssigned, setPitchSlotsAssigned] = useState(0);
  const [judgesCount, setJudgesCount] = useState(0);
  const [evaluationsCount, setEvaluationsCount] = useState(0);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const [
        { data: teamList },
        { data: verifList },
        { data: profilesList },
        { data: slotsList },
        { data: judgesList },
        { data: scoresList },
      ] = await Promise.all([
        supabase.from('teams').select('*'),
        supabase.from('eureka_verifications').select('*'),
        supabase.from('startup_profiles').select('id, pitch_deck_url, pitch_deck_file_path'),
        supabase.from('pitch_slots').select('id, team_id'),
        supabase.from('judges').select('id, is_active'),
        supabase.from('scores').select('id'),
      ]);

      if (teamList) setTeams(teamList as Team[]);
      if (verifList) setVerifications(verifList as EurekaVerification[]);

      const decks = (profilesList || []).filter(p => p.pitch_deck_url || p.pitch_deck_file_path).length;
      setPitchDecksCount(decks);

      const assignedSlots = (slotsList || []).filter(s => s.team_id).length;
      setPitchSlotsAssigned(assignedSlots);

      const activeJudges = (judgesList || []).filter(j => j.is_active).length;
      setJudgesCount(activeJudges);

      setEvaluationsCount(scoresList?.length || 0);
    } catch (err) {
      logger.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const totalTeams = teams.length;
  const submittedTeams = teams.filter(t => t.application_status !== 'draft').length;
  const draftTeams = totalTeams - submittedTeams;
  const verifiedTeams = verifications.filter(v => v.verification_status === 'verified').length;
  const pendingVerifications = verifications.filter(v => v.verification_status === 'pending' || !v.verification_status).length;
  const shortlistedTeams = teams.filter(t => ['shortlisted', 'pitch_completed', 'finalist', 'winner'].includes(t.application_status)).length;
  const eligibleTeams = teams.filter(t => ['eligible', 'shortlisted', 'pitch_completed', 'finalist', 'winner'].includes(t.application_status)).length;

  const targetShortlist = EVENT_CONFIG.MIN_SHORTLIST_TARGET || 20;
  const shortlistPercent = Math.min(100, Math.round((shortlistedTeams / targetShortlist) * 100));

  const ALL_DOMAINS = EVENT_CONFIG.DOMAINS.map(d => d.value);
  const ALL_STAGES = EVENT_CONFIG.STAGES.map(s => s.value);

  // Domain breakdown
  const domainCounts = ALL_DOMAINS.reduce((acc, domain) => {
    acc[domain] = 0;
    return acc;
  }, {} as Record<string, number>);

  teams.forEach((t) => {
    const d = t.startup_domain || 'other';
    domainCounts[d] = (domainCounts[d] || 0) + 1;
  });

  // Stage breakdown
  const stageCounts = ALL_STAGES.reduce((acc, stage) => {
    acc[stage] = 0;
    return acc;
  }, {} as Record<string, number>);

  teams.forEach((t) => {
    const s = t.startup_stage || 'idea';
    stageCounts[s] = (stageCounts[s] || 0) + 1;
  });

  return (
    <div className="admin-dashboard-container">
      {/* Top Header */}
      <div className="admin-page-header">
        <div className="admin-page-header__content">
          <div className="admin-page-header__badge">
            <ShieldCheck size={14} />
            <span>Executive Command Center</span>
          </div>
          <h1 className="admin-page-header__title">Executive Event Overview</h1>
          <p className="admin-page-header__subtitle">
            Authoritative candidate pipeline, Eureka! reconciliation throughput, and pitch day readiness telemetry.
          </p>
        </div>

        <div className="admin-page-header__actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchStats}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Data</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/admin/export')}
          >
            <FileSpreadsheet size={14} />
            <span>Master Data Export</span>
          </Button>
        </div>
      </div>

      {/* 4 Primary Executive Bento Cards */}
      <div className="dashboard-bento-grid">
        {/* Card 1: Total Registrations */}
        <div className="bento-card" onClick={() => navigate('/admin/registrations')}>
          <div className="bento-card__top">
            <div className="bento-card__icon-wrap bento-card__icon-wrap--blue">
              <Users size={22} />
            </div>
            <span className="bento-card__chip bento-card__chip--active">Active Funnel</span>
          </div>

          <div className="bento-card__body">
            <span className="bento-card__label">Total Applications</span>
            <span className="bento-card__value">{submittedTeams}</span>
            <span className="bento-card__sub">
              {draftTeams > 0 ? `${draftTeams} in draft` : '100% submitted'} • {totalTeams} total entries
            </span>
          </div>

          <div className="bento-card__footer">
            <span>Manage Candidates</span>
            <ArrowRight size={14} className="bento-card__arrow" />
          </div>
        </div>

        {/* Card 2: Eureka Verification */}
        <div className="bento-card" onClick={() => navigate('/admin/registrations?status=verification_pending')}>
          <div className="bento-card__top">
            <div className="bento-card__icon-wrap bento-card__icon-wrap--amber">
              <ShieldCheck size={22} />
            </div>
            <span className="bento-card__chip">NEC2685106</span>
          </div>

          <div className="bento-card__body">
            <span className="bento-card__label">Eureka! Verification</span>
            <span className="bento-card__value">{verifiedTeams} Verified</span>
            <span className="bento-card__sub">
              {pendingVerifications} awaiting reconciliation
            </span>
          </div>

          <div className="bento-card__footer">
            <span>Review Queue</span>
            <ArrowRight size={14} className="bento-card__arrow" />
          </div>
        </div>

        {/* Card 3: Pitch Shortlist Target */}
        <div className="bento-card" onClick={() => navigate('/admin/registrations?status=shortlisted')}>
          <div className="bento-card__top">
            <div className="bento-card__icon-wrap bento-card__icon-wrap--purple">
              <Award size={22} />
            </div>
            <span className="bento-card__chip">Target: {targetShortlist}</span>
          </div>

          <div className="bento-card__body">
            <span className="bento-card__label">Shortlisted Finalists</span>
            <span className="bento-card__value">{shortlistedTeams} / {targetShortlist}</span>
            <div className="bento-card__progress-bar-bg">
              <div
                className="bento-card__progress-bar-fill"
                style={{ width: `${shortlistPercent}%` }}
              />
            </div>
            <span className="bento-card__sub">
              {eligibleTeams} teams eligible for pitch selection
            </span>
          </div>

          <div className="bento-card__footer">
            <span>View Shortlist</span>
            <ArrowRight size={14} className="bento-card__arrow" />
          </div>
        </div>

        {/* Card 4: Event & Jury Operations */}
        <div className="bento-card" onClick={() => navigate('/admin/settings')}>
          <div className="bento-card__top">
            <div className="bento-card__icon-wrap bento-card__icon-wrap--green">
              <Presentation size={22} />
            </div>
            <span className="bento-card__chip">Jury Live</span>
          </div>

          <div className="bento-card__body">
            <span className="bento-card__label">Pitch Day Readiness</span>
            <span className="bento-card__value">{pitchSlotsAssigned} Slots Assigned</span>
            <span className="bento-card__sub">
              {judgesCount} active judges • {evaluationsCount} evaluations
            </span>
          </div>

          <div className="bento-card__footer">
            <span>Configure Logistics</span>
            <ArrowRight size={14} className="bento-card__arrow" />
          </div>
        </div>
      </div>

      {/* Unified Operational Pipeline Funnel Strip */}
      <div className="dashboard-pipeline-card">
        <div className="dashboard-pipeline-card__header">
          <div className="dashboard-pipeline-card__title-wrap">
            <CheckCircle2 size={18} color="var(--color-primary, #0064e0)" />
            <h2 className="dashboard-pipeline-card__title">Candidate Lifecycle Throughput Funnel</h2>
          </div>
          <span style={{ fontSize: '12px', color: 'var(--color-steel)' }}>
            Real-time event lifecycle progression
          </span>
        </div>

        <div className="dashboard-pipeline-steps">
          <div className="pipeline-step-tile">
            <span className="pipeline-step-tile__index">01. Intake</span>
            <span className="pipeline-step-tile__value">{submittedTeams}</span>
            <span className="pipeline-step-tile__label">Registrations</span>
          </div>

          <div className="pipeline-step-tile">
            <span className="pipeline-step-tile__index">02. Verified</span>
            <span className="pipeline-step-tile__value" style={{ color: '#0064e0' }}>{verifiedTeams}</span>
            <span className="pipeline-step-tile__label">Eureka Verified</span>
          </div>

          <div className="pipeline-step-tile">
            <span className="pipeline-step-tile__index">03. Assets</span>
            <span className="pipeline-step-tile__value" style={{ color: '#ea580c' }}>{pitchDecksCount}</span>
            <span className="pipeline-step-tile__label">Pitch Decks</span>
          </div>

          <div className="pipeline-step-tile">
            <span className="pipeline-step-tile__index">04. Shortlist</span>
            <span className="pipeline-step-tile__value" style={{ color: '#9333ea' }}>{shortlistedTeams}</span>
            <span className="pipeline-step-tile__label">Finalists</span>
          </div>

          <div className="pipeline-step-tile">
            <span className="pipeline-step-tile__index">05. Schedule</span>
            <span className="pipeline-step-tile__value" style={{ color: '#0d9488' }}>{pitchSlotsAssigned}</span>
            <span className="pipeline-step-tile__label">Pitch Slots</span>
          </div>

          <div className="pipeline-step-tile">
            <span className="pipeline-step-tile__index">06. Scored</span>
            <span className="pipeline-step-tile__value" style={{ color: '#059669' }}>{evaluationsCount}</span>
            <span className="pipeline-step-tile__label">Evaluations</span>
          </div>
        </div>
      </div>

      {/* Analytics Breakdown Grid */}
      <div className="dashboard-analytics-grid">
        {/* Domain Breakdown */}
        <div className="analytics-panel">
          <div className="analytics-panel__header">
            <div className="analytics-panel__title-wrap">
              <Layers size={18} color="var(--color-primary, #0064e0)" />
              <h3 className="analytics-panel__title">Domain Distribution</h3>
            </div>
            <span className="analytics-panel__count">{totalTeams} Startups</span>
          </div>

          <div className="analytics-progress-list">
            {EVENT_CONFIG.DOMAINS.map(d => {
              const count = domainCounts[d.value] || 0;
              const percent = totalTeams > 0 ? Math.round((count / totalTeams) * 100) : 0;
              return (
                <div key={d.value} className="analytics-progress-item">
                  <div className="analytics-progress-item__info">
                    <span className="analytics-progress-item__label">{d.label}</span>
                    <span className="analytics-progress-item__val">{count} ({percent}%)</span>
                  </div>
                  <div className="analytics-progress-item__bar-bg">
                    <div
                      className="analytics-progress-item__bar-fill"
                      style={{ width: `${percent}%`, backgroundColor: 'var(--color-primary, #0064e0)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stage Breakdown */}
        <div className="analytics-panel">
          <div className="analytics-panel__header">
            <div className="analytics-panel__title-wrap">
              <TrendingUp size={18} color="#0284c7" />
              <h3 className="analytics-panel__title">Startup Stage Distribution</h3>
            </div>
            <span className="analytics-panel__count">{totalTeams} Startups</span>
          </div>

          <div className="analytics-progress-list">
            {EVENT_CONFIG.STAGES.map(s => {
              const count = stageCounts[s.value] || 0;
              const percent = totalTeams > 0 ? Math.round((count / totalTeams) * 100) : 0;
              return (
                <div key={s.value} className="analytics-progress-item">
                  <div className="analytics-progress-item__info">
                    <span className="analytics-progress-item__label">{s.label}</span>
                    <span className="analytics-progress-item__val">{count} ({percent}%)</span>
                  </div>
                  <div className="analytics-progress-item__bar-bg">
                    <div
                      className="analytics-progress-item__bar-fill"
                      style={{ width: `${percent}%`, backgroundColor: '#0284c7' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Action Shortcuts Console */}
      <div className="dashboard-actions-card">
        <div className="dashboard-actions-card__info">
          <h3 className="dashboard-actions-card__title">Quick Administrative Operations</h3>
          <p className="dashboard-actions-card__sub">
            Direct shortcuts to candidate review queues, master sheets, and event configuration.
          </p>
        </div>

        <div className="dashboard-actions-card__buttons">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/registrations')}
          >
            <Users size={14} />
            <span>Applications Directory</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/registrations?status=verification_pending')}
          >
            <UserCheck size={14} />
            <span>Verify Candidates</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/settings')}
          >
            <Settings size={14} />
            <span>Event Settings</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/admin/export')}
          >
            <span>Master Export Center</span>
            <ChevronRight size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
};
