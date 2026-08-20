import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Award, XCircle,
  FileSpreadsheet, ArrowRight, ShieldCheck,
  TrendingUp, Layers, RefreshCw
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { supabase } from '../../lib/supabase';
import type { Team, EurekaVerification } from '../../lib/database.types';
import './AdminDashboard.css';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<Team[]>([]);
  const [verifications, setVerifications] = useState<EurekaVerification[]>([]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const { data: teamList } = await supabase
        .from('teams')
        .select('*');
      if (teamList) setTeams(teamList as Team[]);

      const { data: verifList } = await supabase
        .from('eureka_verifications')
        .select('*');
      if (verifList) setVerifications(verifList as EurekaVerification[]);
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const totalTeams = teams.length;
  const submittedTeams = teams.filter(t => t.application_status !== 'draft').length;
  const verifiedTeams = verifications.filter(v => v.verification_status === 'verified').length;
  const pendingVerifications = verifications.filter(v => v.verification_status === 'pending' || !v.verification_status).length;
  const shortlistedTeams = teams.filter(t => ['shortlisted', 'pitch_completed', 'finalist', 'winner'].includes(t.application_status)).length;
  const ineligibleTeams = teams.filter(t => t.application_status === 'ineligible').length;

  // Standard domains list per PRD & schema
  const ALL_DOMAINS = [
    'ai_ml',
    'fintech',
    'healthtech',
    'edtech',
    'agritech',
    'sustainability',
    'ecommerce',
    'saas',
    'social_impact',
    'other',
  ];

  // Standard stages list per PRD & schema
  const ALL_STAGES = [
    'idea',
    'prototype',
    'mvp',
    'early_revenue',
    'growth',
  ];

  // Domain breakdown - ensure all standard domains are initialized to 0
  const domainCounts = ALL_DOMAINS.reduce((acc, domain) => {
    acc[domain] = 0;
    return acc;
  }, {} as Record<string, number>);

  teams.forEach((t) => {
    const d = t.startup_domain || 'other';
    domainCounts[d] = (domainCounts[d] || 0) + 1;
  });

  // Stage breakdown - ensure all standard stages are initialized to 0
  const stageCounts = ALL_STAGES.reduce((acc, stage) => {
    acc[stage] = 0;
    return acc;
  }, {} as Record<string, number>);

  teams.forEach((t) => {
    const s = t.startup_stage || 'idea';
    stageCounts[s] = (stageCounts[s] || 0) + 1;
  });

  return (
    <div className="admin-dashboard-page">
      <div className="container">
        {/* Top Header */}
        <div className="admin-header">
          <div>
            <span className="admin-badge">Admin Operations Console</span>
            <h1 className="admin-title">RISExEureka! Control Room</h1>
            <p className="admin-subtitle">
              Real-time telemetry, verification pipelines, and event operations
            </p>
          </div>
          <div className="admin-header__actions">
            <Button
              variant="ghost"
              onClick={fetchStats}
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
              Export Excel / CSV
            </Button>
          </div>
        </div>

        {/* Metric Cards Row */}
        <div className="metrics-grid">
          <Card variant="default" className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">Total Registrations</span>
              <Users size={18} className="text-primary" />
            </div>
            <div className="metric-card__value">{totalTeams}</div>
            <span className="metric-card__hint">{submittedTeams} submitted applications</span>
          </Card>

          <Card variant="default" className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">Eureka! Verified</span>
              <ShieldCheck size={18} className="text-success" />
            </div>
            <div className="metric-card__value">{verifiedTeams}</div>
            <span className="metric-card__hint">{pendingVerifications} pending verification</span>
          </Card>

          <Card variant="default" className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">Shortlisted Teams</span>
              <Award size={18} className="text-attention" />
            </div>
            <div className="metric-card__value">{shortlistedTeams}</div>
            <span className="metric-card__hint">Target: 20+ campus finalists</span>
          </Card>

          <Card variant="default" className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">Ineligible / Rejected</span>
              <XCircle size={18} className="text-critical" />
            </div>
            <div className="metric-card__value">{ineligibleTeams}</div>
            <span className="metric-card__hint">Missing NEC ID / Invalid criteria</span>
          </Card>
        </div>

        {/* Quick Operations Strip */}
        <Card variant="promo-strip" className="admin-action-strip">
          <div>
            <h3 style={{ fontSize: 'var(--font-size-subtitle-lg)', fontWeight: 'bold', marginBottom: '4px' }}>
              Pending Action Items
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--font-size-body-sm)' }}>
              There are {pendingVerifications} submitted teams awaiting Eureka! referral verification against NEC2685106.
            </p>
          </div>
          <Button
            variant="buy-cta"
            onClick={() => navigate('/admin/registrations?status=verification_pending')}
            icon={<ArrowRight size={16} />}
          >
            Review Pending Teams
          </Button>
        </Card>

        {/* Breakdown Grids */}
        <div className="breakdown-grid">
          {/* Domain Breakdown */}
          <Card variant="feature">
            <div className="breakdown-header">
              <Layers size={18} className="text-primary" />
              <h3>Domain Distribution</h3>
            </div>
            <div className="breakdown-list">
              {Object.entries(domainCounts).map(([domain, count]) => {
                const percent = totalTeams > 0 ? Math.round((count / totalTeams) * 100) : 0;
                return (
                  <div key={domain} className="breakdown-item">
                    <div className="breakdown-item__meta">
                      <span className="breakdown-item__name">
                        {domain.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="breakdown-item__count">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <div className="breakdown-bar">
                      <div
                        className="breakdown-bar__fill"
                        style={{ width: `${percent}%`, backgroundColor: 'var(--color-primary)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Startup Stage Breakdown */}
          <Card variant="feature">
            <div className="breakdown-header">
              <TrendingUp size={18} className="text-attention" />
              <h3>Startup Stage Breakdown</h3>
            </div>
            <div className="breakdown-list">
              {Object.entries(stageCounts).map(([stage, count]) => {
                const percent = totalTeams > 0 ? Math.round((count / totalTeams) * 100) : 0;
                return (
                  <div key={stage} className="breakdown-item">
                    <div className="breakdown-item__meta">
                      <span className="breakdown-item__name">
                        {stage.toUpperCase()}
                      </span>
                      <span className="breakdown-item__count">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <div className="breakdown-bar">
                      <div
                        className="breakdown-bar__fill"
                        style={{ width: `${percent}%`, backgroundColor: 'var(--color-ink-deep)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
