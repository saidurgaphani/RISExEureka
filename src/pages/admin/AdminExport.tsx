import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet, Download,
  ShieldCheck, Calendar, ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { supabase } from '../../lib/supabase';
import './AdminExport.css';

export const AdminExport: React.FC = () => {
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const fetchFullExportData = async () => {
    const { data: teams } = await supabase.from('teams').select('*');
    const { data: members } = await supabase.from('team_members').select('*');
    const { data: profiles } = await supabase.from('startup_profiles').select('*');
    const { data: verifications } = await supabase.from('eureka_verifications').select('*');
    const { data: slots } = await supabase.from('pitch_slots').select('*');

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

    return teams.map((t: any) => {
      const teamMems = memberMap.get(t.id) || [];
      const leader = teamMems.find((m: any) => m.is_leader);
      const mem2 = teamMems.find((m: any) => m.member_number === 2);
      const mem3 = teamMems.find((m: any) => m.member_number === 3);
      const prof = profileMap.get(t.id) || {};
      const ver = verifMap.get(t.id) || {};
      const slot = slotMap.get(t.id) || {};

      return {
        'Registration ID': t.registration_id || 'DRAFT',
        'Team Name': t.team_name,
        'Application Status': t.application_status,
        'Team Size': t.team_size,
        'Startup Stage': t.startup_stage,
        'Domain': t.startup_domain,
        'Leader Name': leader?.full_name || '',
        'Leader Email': leader?.email || '',
        'Leader Phone': leader?.phone || '',
        'Leader College': leader?.college || '',
        'Leader City': leader?.city || '',
        'Member 2 Name': mem2?.full_name || '',
        'Member 2 Email': mem2?.email || '',
        'Member 2 Phone': mem2?.phone || '',
        'Member 3 Name': mem3?.full_name || '',
        'Member 3 Email': mem3?.email || '',
        'Member 3 Phone': mem3?.phone || '',
        'Problem Statement': prof.problem_statement || '',
        'Solution': prof.solution || '',
        'Target Market': prof.target_customers || '',
        'USP / Innovation': prof.usp_innovation || '',
        'Business Model': prof.business_model || '',
        'Current Traction': prof.current_traction || '',
        'Pitch Deck Link': prof.pitch_deck_url || '',
        'Demo Link': prof.demo_url || '',
        'Website': prof.website_url || '',
        'Eureka Registration Status': ver.registration_status || '',
        'Eureka Team ID': ver.eureka_team_id || '',
        'NEC Code Used': 'NEC2685106',
        'Eureka Verification Status': ver.verification_status || '',
        'Pitch Slot Time': slot.start_time || '',
        'Pitch Venue': slot.venue || '',
        'Submitted At': t.submitted_at || '',
      };
    });
  };

  const handleExport = async (format: 'xlsx' | 'csv', filterType?: 'master' | 'logistics' | 'eureka') => {
    setExporting(true);
    setExportSuccess(false);

    try {
      const fullData = await fetchFullExportData();
      let outputData: Record<string, any>[] = fullData;

      if (filterType === 'logistics') {
        outputData = fullData.map(d => ({
          'Registration ID': d['Registration ID'],
          'Team Name': d['Team Name'],
          'Status': d['Application Status'],
          'Domain': d['Domain'],
          'Stage': d['Startup Stage'],
          'Leader Name': d['Leader Name'],
          'Leader Phone': d['Leader Phone'],
          'Leader Email': d['Leader Email'],
          'Pitch Deck Link': d['Pitch Deck Link'],
          'Slot Time': d['Pitch Slot Time'],
          'Venue': d['Pitch Venue'],
        }));
      } else if (filterType === 'eureka') {
        outputData = fullData.map(d => ({
          'Registration ID': d['Registration ID'],
          'Team Name': d['Team Name'],
          'Leader Name': d['Leader Name'],
          'Leader Email': d['Leader Email'],
          'Eureka Status': d['Eureka Registration Status'],
          'Eureka Team ID': d['Eureka Team ID'],
          'Required NEC ID': d['NEC Code Used'],
          'Verification Status': d['Eureka Verification Status'],
        }));
      }

      const worksheet = XLSX.utils.json_to_sheet(outputData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'RISExEureka Data');

      const fileName = `RISExEureka_${filterType || 'master'}_${new Date().toISOString().slice(0, 10)}`;

      if (format === 'xlsx') {
        XLSX.writeFile(workbook, `${fileName}.xlsx`);
      } else {
        XLSX.writeFile(workbook, `${fileName}.csv`, { bookType: 'csv' });
      }

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to generate export file.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="admin-export-page">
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
            <span className="admin-badge">Data Operations</span>
            <h1 className="admin-title">Data Export Center</h1>
            <p className="admin-subtitle">
              Generate structured Excel and CSV spreadsheets for jury panels, logistics, and verification audits.
            </p>
          </div>
        </div>

        {exportSuccess && (
          <div className="export-success-banner animate-fade-in-up">
            Export generated and downloaded successfully!
          </div>
        )}

        <div className="export-cards-grid">
          {/* 1. Master Export */}
          <Card variant="feature" className="export-card">
            <div className="export-card__icon-wrapper">
              <FileSpreadsheet size={28} className="text-primary" />
            </div>
            <h2 className="export-card__title">Complete Master Dossier</h2>
            <p className="export-card__desc">
              All registered teams, team members, startup pitch info, URL links, Eureka IDs, and verification statuses in a unified sheet.
            </p>
            <div className="export-card__actions">
              <Button
                variant="primary"
                onClick={() => handleExport('xlsx', 'master')}
                loading={exporting}
                icon={<Download size={16} />}
              >
                Download Excel (.xlsx)
              </Button>
              <Button
                variant="ghost"
                onClick={() => handleExport('csv', 'master')}
                loading={exporting}
              >
                Download CSV
              </Button>
            </div>
          </Card>

          {/* 2. Pitch Logistics */}
          <Card variant="feature" className="export-card">
            <div className="export-card__icon-wrapper">
              <Calendar size={28} className="text-attention" />
            </div>
            <h2 className="export-card__title">Pitch Day & Jury Roster</h2>
            <p className="export-card__desc">
              Curated for event day coordinators and jury judges: Team names, leader contacts, pitch deck links, assigned slots, and venue details.
            </p>
            <div className="export-card__actions">
              <Button
                variant="primary"
                onClick={() => handleExport('xlsx', 'logistics')}
                loading={exporting}
                icon={<Download size={16} />}
              >
                Download Excel (.xlsx)
              </Button>
              <Button
                variant="ghost"
                onClick={() => handleExport('csv', 'logistics')}
                loading={exporting}
              >
                Download CSV
              </Button>
            </div>
          </Card>

          {/* 3. Eureka Verification Audit */}
          <Card variant="feature" className="export-card">
            <div className="export-card__icon-wrapper">
              <ShieldCheck size={28} className="text-success" />
            </div>
            <h2 className="export-card__title">Eureka! Verification Audit</h2>
            <p className="export-card__desc">
              Tailored for verifying applicant IDs against the national Eureka! portal with referral code <code>NEC2685106</code>.
            </p>
            <div className="export-card__actions">
              <Button
                variant="primary"
                onClick={() => handleExport('xlsx', 'eureka')}
                loading={exporting}
                icon={<Download size={16} />}
              >
                Download Excel (.xlsx)
              </Button>
              <Button
                variant="ghost"
                onClick={() => handleExport('csv', 'eureka')}
                loading={exporting}
              >
                Download CSV
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
