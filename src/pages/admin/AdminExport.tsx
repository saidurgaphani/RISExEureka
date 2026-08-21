import React, { useState } from 'react';
import {
  FileSpreadsheet, Download,
  ShieldCheck, Calendar, Award, CheckCircle2,
  Users
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { logger } from '../../lib/logger';
import { sanitizeCsvCell } from '../../lib/validation';
import { EVENT_CONFIG } from '../../config/event.config';
import './AdminExport.css';

export const AdminExport: React.FC = () => {
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [activeExportType, setActiveExportType] = useState<string | null>(null);

  const fetchFullExportData = async () => {
    const [
      { data: teams },
      { data: members },
      { data: profiles },
      { data: verifications },
      { data: slots },
      { data: scores },
    ] = await Promise.all([
      supabase.from('teams').select('*').order('created_at', { ascending: false }),
      supabase.from('team_members').select('*'),
      supabase.from('startup_profiles').select('*'),
      supabase.from('eureka_verifications').select('*'),
      supabase.from('pitch_slots').select('*'),
      supabase.from('scores').select('*'),
    ]);

    if (!teams) return [];

    const memberMap = new Map<string, any[]>();
    members?.forEach((m: any) => {
      const arr = memberMap.get(m.team_id) || [];
      arr.push(m);
      memberMap.set(m.team_id, arr);
    });

    const profileMap = new Map<string, any>();
    profiles?.forEach((p: any) => profileMap.set(p.team_id, p));

    const verifMap = new Map<string, any>();
    verifications?.forEach((v: any) => verifMap.set(v.team_id, v));

    const slotMap = new Map<string, any>();
    slots?.forEach((s: any) => slotMap.set(s.team_id, s));

    const scoresMap = new Map<string, any[]>();
    scores?.forEach((sc: any) => {
      const arr = scoresMap.get(sc.team_id) || [];
      arr.push(sc);
      scoresMap.set(sc.team_id, arr);
    });

    return teams.map((t: any) => {
      const teamMems = memberMap.get(t.id) || [];
      const leader = teamMems.find((m: any) => m.is_leader);
      const mem2 = teamMems.find((m: any) => m.member_number === 2);
      const mem3 = teamMems.find((m: any) => m.member_number === 3);
      const prof = profileMap.get(t.id) || {};
      const ver = verifMap.get(t.id) || {};
      const slot = slotMap.get(t.id) || {};
      const teamScores = scoresMap.get(t.id) || [];

      const avgScore = teamScores.length > 0
        ? (teamScores.reduce((sum, s) => sum + (
            (s.problem_need || 0) + (s.innovation_usp || 0) + (s.solution || 0) +
            (s.market_potential || 0) + (s.business_model || 0) + (s.feasibility || 0) +
            (s.pitch_quality || 0) + (s.qa_score || 0)
          ), 0) / teamScores.length).toFixed(1)
        : 'N/A';

      return {
        'Registration ID': sanitizeCsvCell(t.registration_id || 'DRAFT'),
        'Team Name': sanitizeCsvCell(t.team_name),
        'Application Status': sanitizeCsvCell(t.application_status),
        'Team Size': t.team_size,
        'Startup Stage': sanitizeCsvCell(t.startup_stage),
        'Domain': sanitizeCsvCell(t.startup_domain),
        'Leader Name': sanitizeCsvCell(leader?.full_name || ''),
        'Leader Email': sanitizeCsvCell(leader?.email || ''),
        'Leader Phone': sanitizeCsvCell(leader?.phone || ''),
        'Leader College': sanitizeCsvCell(leader?.college || ''),
        'Leader City': sanitizeCsvCell(leader?.city || ''),
        'Member 2 Name': sanitizeCsvCell(mem2?.full_name || ''),
        'Member 2 Email': sanitizeCsvCell(mem2?.email || ''),
        'Member 2 Phone': sanitizeCsvCell(mem2?.phone || ''),
        'Member 3 Name': sanitizeCsvCell(mem3?.full_name || ''),
        'Member 3 Email': sanitizeCsvCell(mem3?.email || ''),
        'Member 3 Phone': sanitizeCsvCell(mem3?.phone || ''),
        'Problem Statement': sanitizeCsvCell(prof.problem_statement || ''),
        'Solution': sanitizeCsvCell(prof.solution || ''),
        'Target Market': sanitizeCsvCell(prof.target_customers || ''),
        'USP / Innovation': sanitizeCsvCell(prof.usp_innovation || ''),
        'Business Model': sanitizeCsvCell(prof.business_model || ''),
        'Current Traction': sanitizeCsvCell(prof.current_traction || ''),
        'Pitch Deck Link': sanitizeCsvCell(prof.pitch_deck_url || ''),
        'Demo Link': sanitizeCsvCell(prof.demo_url || ''),
        'Website': sanitizeCsvCell(prof.website_url || ''),
        'Eureka Registration Status': sanitizeCsvCell(ver.registration_status || ''),
        'Eureka Team ID': sanitizeCsvCell(ver.eureka_team_id || ''),
        'NEC Code Used': sanitizeCsvCell(EVENT_CONFIG.REQUIRED_NEC_ID),
        'Eureka Verification Status': sanitizeCsvCell(ver.verification_status || ''),
        'Pitch Slot Time': sanitizeCsvCell(slot.start_time || ''),
        'Pitch Venue': sanitizeCsvCell(slot.venue || ''),
        'Average Score (out of 80)': avgScore,
        'Total Evaluations': teamScores.length,
        'Submitted At': sanitizeCsvCell(t.submitted_at || ''),
      };
    });
  };

  const handleExport = async (format: 'xlsx' | 'csv', filterType: 'master' | 'eligible' | 'logistics' | 'scores' | 'eureka') => {
    setExporting(true);
    setExportSuccess(false);
    setActiveExportType(filterType);

    try {
      const XLSX = await import('xlsx');
      const fullData = await fetchFullExportData();
      let outputData: Record<string, any>[] = fullData;

      if (filterType === 'eligible') {
        outputData = fullData.filter(d => ['eligible', 'shortlisted', 'pitch_completed', 'finalist', 'winner'].includes(d['Application Status']));
      } else if (filterType === 'logistics') {
        outputData = fullData.map(d => ({
          'Registration ID': d['Registration ID'],
          'Team Name': d['Team Name'],
          'Status': d['Application Status'],
          'Team Size': d['Team Size'],
          'Leader Name': d['Leader Name'],
          'Leader Phone': d['Leader Phone'],
          'Leader College': d['Leader College'],
          'Pitch Slot': d['Pitch Slot Time'],
          'Venue': d['Pitch Venue'],
        }));
      } else if (filterType === 'scores') {
        outputData = fullData.map(d => ({
          'Registration ID': d['Registration ID'],
          'Team Name': d['Team Name'],
          'Domain': d['Domain'],
          'Stage': d['Startup Stage'],
          'Status': d['Application Status'],
          'Average Score (out of 80)': d['Average Score (out of 80)'],
          'Total Evaluations': d['Total Evaluations'],
          'Leader Contact': `${d['Leader Name']} (${d['Leader Phone']})`,
        }));
      } else if (filterType === 'eureka') {
        outputData = fullData.map(d => ({
          'Registration ID': d['Registration ID'],
          'Team Name': d['Team Name'],
          'Leader Name': d['Leader Name'],
          'Leader Email': d['Leader Email'],
          'Leader Phone': d['Leader Phone'],
          'Eureka Status': d['Eureka Registration Status'],
          'Eureka Team ID': d['Eureka Team ID'],
          'NEC Code': d['NEC Code Used'],
          'Verification Status': d['Eureka Verification Status'],
        }));
      }

      const worksheet = XLSX.utils.json_to_sheet(outputData);
      const workbook = XLSX.utils.book_new();
      const sheetName = filterType.toUpperCase();
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

      const todayStr = new Date().toISOString().split('T')[0];
      const filename = `risexeureka-export-${filterType}-${todayStr}.${format}`;

      XLSX.writeFile(workbook, filename, { bookType: format === 'csv' ? 'csv' : 'xlsx' });
      setExportSuccess(true);
      logger.track('admin_data_exported', { format, filterType, count: outputData.length });
    } catch (err) {
      logger.error('Error during data export:', err);
      alert('Failed to export dataset. Please try again.');
    } finally {
      setExporting(false);
      setActiveExportType(null);
    }
  };

  return (
    <div className="admin-export-container">
      {/* Top Header */}
      <div className="admin-page-header">
        <div className="admin-page-header__content">
          <div className="admin-page-header__badge">
            <FileSpreadsheet size={15} />
            <span>Master Data Intelligence</span>
          </div>
          <h1 className="admin-page-header__title">Data Export Center</h1>
          <p className="admin-page-header__subtitle">
            Generate and export authoritative rosters, logistics schedules, jury scoring sheets, and verification audits.
          </p>
        </div>
      </div>

      {exportSuccess && (
        <div className="export-success-banner">
          <CheckCircle2 size={20} />
          <span>Export generated successfully! The file has been prepared and downloaded in your browser.</span>
        </div>
      )}

      <div className="export-cards-grid">
        {/* Card 1: Master Registration Roster */}
        <div className="export-card">
          <div className="export-card__icon-wrap export-card__icon-wrap--blue">
            <FileSpreadsheet size={24} />
          </div>
          <h3 className="export-card__title">Master Registration Roster</h3>
          <p className="export-card__desc">
            Complete database snapshot containing all candidate dossiers, team members, contact numbers, startup proposals, pitch deck links, and status tags.
          </p>

          <div className="export-card__actions">
            <Button
              variant="primary"
              onClick={() => handleExport('xlsx', 'master')}
              loading={exporting && activeExportType === 'master'}
            >
              <Download size={14} />
              <span>Export Master Roster (.xlsx)</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('csv', 'master')}
              disabled={exporting}
            >
              <span>Export as CSV (.csv)</span>
            </Button>
          </div>
        </div>

        {/* Card 2: Pitch Day Eligible Teams */}
        <div className="export-card">
          <div className="export-card__icon-wrap export-card__icon-wrap--purple">
            <Award size={24} />
          </div>
          <h3 className="export-card__title">Eligible & Shortlisted Teams</h3>
          <p className="export-card__desc">
            Filtered candidate dataset containing only teams approved for pitch evaluation, shortlisted finalists, and category contenders.
          </p>

          <div className="export-card__actions">
            <Button
              variant="primary"
              onClick={() => handleExport('xlsx', 'eligible')}
              loading={exporting && activeExportType === 'eligible'}
            >
              <Download size={14} />
              <span>Export Eligible Teams (.xlsx)</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('csv', 'eligible')}
              disabled={exporting}
            >
              <span>Export as CSV (.csv)</span>
            </Button>
          </div>
        </div>

        {/* Card 3: Logistics & Stage Manager Sheet */}
        <div className="export-card">
          <div className="export-card__icon-wrap export-card__icon-wrap--green">
            <Calendar size={24} />
          </div>
          <h3 className="export-card__title">Event Logistics & Pitch Schedule</h3>
          <p className="export-card__desc">
            Streamlined schedule sheet tailored for campus organizing committee, stage managers, timekeepers, and badge desk coordinators.
          </p>

          <div className="export-card__actions">
            <Button
              variant="primary"
              onClick={() => handleExport('xlsx', 'logistics')}
              loading={exporting && activeExportType === 'logistics'}
            >
              <Download size={14} />
              <span>Export Pitch Schedule (.xlsx)</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('csv', 'logistics')}
              disabled={exporting}
            >
              <span>Export as CSV (.csv)</span>
            </Button>
          </div>
        </div>

        {/* Card 4: Jury Scores & Evaluations */}
        <div className="export-card">
          <div className="export-card__icon-wrap export-card__icon-wrap--teal">
            <Users size={24} />
          </div>
          <h3 className="export-card__title">Jury Scores & Evaluations</h3>
          <p className="export-card__desc">
            Aggregated pitch scores across all 8 rubric criteria, judge remarks, strengths, improvement notes, and ranked leaderboard.
          </p>

          <div className="export-card__actions">
            <Button
              variant="primary"
              onClick={() => handleExport('xlsx', 'scores')}
              loading={exporting && activeExportType === 'scores'}
            >
              <Download size={14} />
              <span>Export Jury Scores (.xlsx)</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('csv', 'scores')}
              disabled={exporting}
            >
              <span>Export as CSV (.csv)</span>
            </Button>
          </div>
        </div>

        {/* Card 5: Eureka! Verification Audit */}
        <div className="export-card">
          <div className="export-card__icon-wrap export-card__icon-wrap--amber">
            <ShieldCheck size={24} />
          </div>
          <h3 className="export-card__title">Eureka! Verification Audit</h3>
          <p className="export-card__desc">
            Reconciliation list verifying candidate Eureka! Team IDs against the IIT Bombay portal with referral code confirmation.
          </p>

          <div className="export-card__actions">
            <Button
              variant="primary"
              onClick={() => handleExport('xlsx', 'eureka')}
              loading={exporting && activeExportType === 'eureka'}
            >
              <Download size={14} />
              <span>Export Verification Audit (.xlsx)</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport('csv', 'eureka')}
              disabled={exporting}
            >
              <span>Export as CSV (.csv)</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
