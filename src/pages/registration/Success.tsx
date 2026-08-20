import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Copy, Check, LayoutDashboard, Printer, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { AuthLoadingSkeleton } from '../../components/AuthLoadingSkeleton';
import { Button } from '../../components/ui/Button';
import './Success.css';

const REQUIRED_NEC_ID = 'NEC2685106';

export const Success: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, appUser } = useAuth();
  const [copied, setCopied] = useState(false);
  const [copiedNec, setCopiedNec] = useState(false);

  const state = location.state as {
    registrationId?: string;
    teamName?: string;
    eurekaTeamId?: string;
    teamLeaderName?: string;
    teamLeaderEmail?: string;
    participantType?: string;
    startupStage?: string;
    startupDomain?: string;
    teamSize?: number;
    submittedAt?: string;
  } | null;

  const [dbTeam, setDbTeam] = useState<{
    registrationId: string;
    teamName: string;
    submittedAt: string;
    teamSize?: number;
    teamLeaderName?: string;
    teamLeaderEmail?: string;
  } | null>(null);
  const [loading, setLoading] = useState(!state);

  // Role guard
  useEffect(() => {
    if (appUser?.role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (appUser?.role === 'judge') {
      navigate('/judge', { replace: true });
    }
  }, [appUser, navigate]);

  // If state is not provided (e.g. direct URL visit or page refresh), load from DB
  useEffect(() => {
    if (!state) {
      const fetchSubmittedTeam = async () => {
        let uid = appUser?.id;
        if (!uid && user?.email) {
          const cleanEmail = user.email.trim().toLowerCase();
          const { data: userData } = await supabase.from('users').select('id').eq('email', cleanEmail).maybeSingle();
          if (userData?.id) uid = userData.id;
        }

        if (!uid) {
          navigate('/dashboard', { replace: true });
          return;
        }

        const { data: teamData } = await supabase
          .from('teams')
          .select('registration_id, team_name, submitted_at, application_status, team_size')
          .eq('leader_user_id', uid)
          .maybeSingle();

        if (!teamData || teamData.application_status === 'draft') {
          navigate('/dashboard', { replace: true });
          return;
        }

        setDbTeam({
          registrationId: teamData.registration_id || 'RISE-EUR-SUBMITTED',
          teamName: teamData.team_name,
          teamSize: teamData.team_size,
          submittedAt: teamData.submitted_at
            ? new Date(teamData.submitted_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
            : new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
          teamLeaderName: appUser?.full_name || user?.displayName || 'Team Leader',
          teamLeaderEmail: user?.email || '',
        });
        setLoading(false);
      };

      fetchSubmittedTeam();
    }
  }, [state, user, appUser, navigate]);

  if (loading && !state) {
    return <AuthLoadingSkeleton />;
  }

  const registrationId = state?.registrationId || dbTeam?.registrationId || 'RISE-EUR-CONFIRMED';
  const teamName = state?.teamName || dbTeam?.teamName || 'Your Team';
  const submittedAt = state?.submittedAt || dbTeam?.submittedAt || new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  const teamLeaderName = state?.teamLeaderName || dbTeam?.teamLeaderName;
  const teamLeaderEmail = state?.teamLeaderEmail || dbTeam?.teamLeaderEmail;
  const teamSize = state?.teamSize || dbTeam?.teamSize;

  const copyRegId = async () => {
    await navigator.clipboard.writeText(registrationId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyNec = async () => {
    await navigator.clipboard.writeText(REQUIRED_NEC_ID);
    setCopiedNec(true);
    setTimeout(() => setCopiedNec(false), 2000);
  };

  return (
    <div className="success-page">
      <div className="container">
        <div className="success-container animate-fade-in-up">
          {/* Official Branding Header */}
          <div className="success-brand-header">
            <div className="success-brand-badge">
              <ShieldCheck size={14} />
              <span>Official Pitching Registration</span>
            </div>
            <span className="success-brand-sub">E-Cell IIT Bombay × RISE</span>
          </div>

          <div className="success-icon-wrapper">
            <CheckCircle2 size={48} className="success-icon" />
          </div>

          <h1 className="success-title">Application Submitted!</h1>
          <p className="success-subtitle">
            Congratulations <strong>{teamName}</strong>, your application for RISExEureka! 2026 has been successfully received and recorded.
          </p>

          {/* Official Registration Slip Card */}
          <div className="reg-id-card">
            <div className="reg-id-header">
              <span className="reg-id-label">OFFICIAL REGISTRATION ID</span>
              <span className="reg-id-status-pill">CONFIRMED</span>
            </div>
            <div className="reg-id-row">
              <span className="reg-id-code">{registrationId}</span>
              <button
                type="button"
                className="reg-id-copy-btn no-print"
                onClick={copyRegId}
                aria-label="Copy Registration ID"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied ? 'Copied' : 'Copy ID'}</span>
              </button>
            </div>
            <p className="reg-id-hint">Save this ID for all official communications, jury evaluations, and status inquiries.</p>

            {/* Receipt Summary Grid */}
            <div className="receipt-meta-grid">
              <div className="receipt-meta-item">
                <span className="receipt-meta-label">Team Name</span>
                <span className="receipt-meta-val">{teamName}</span>
              </div>
              {teamLeaderName && (
                <div className="receipt-meta-item">
                  <span className="receipt-meta-label">Team Leader</span>
                  <span className="receipt-meta-val">{teamLeaderName}</span>
                </div>
              )}
              {teamLeaderEmail && (
                <div className="receipt-meta-item">
                  <span className="receipt-meta-label">Contact Email</span>
                  <span className="receipt-meta-val">{teamLeaderEmail}</span>
                </div>
              )}
              {teamSize && (
                <div className="receipt-meta-item">
                  <span className="receipt-meta-label">Team Size</span>
                  <span className="receipt-meta-val">{teamSize} Member{teamSize > 1 ? 's' : ''}</span>
                </div>
              )}
              <div className="receipt-meta-item">
                <span className="receipt-meta-label">Submitted On</span>
                <span className="receipt-meta-val">{submittedAt}</span>
              </div>
              <div className="receipt-meta-item">
                <span className="receipt-meta-label">Eureka! Referral Code</span>
                <span className="receipt-meta-val font-mono">{REQUIRED_NEC_ID}</span>
              </div>
            </div>
          </div>

          {/* Next Steps Section */}
          <div className="next-steps-section">
            <h2 className="next-steps-title">Next Steps</h2>
            <div className="next-steps-list">
              <div className="next-step-item">
                <div className="step-badge">1</div>
                <div className="step-item-content">
                  <h3>Verify Official Eureka! Registration</h3>
                  <p>
                    Ensure your team registration on the national IIT Bombay Eureka! portal uses referral code:
                  </p>
                  <div className="nec-inline-pill">
                    <code>{REQUIRED_NEC_ID}</code>
                    <button onClick={copyNec} className="nec-copy-inline no-print" aria-label="Copy NEC ID">
                      {copiedNec ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="next-step-item">
                <div className="step-badge">2</div>
                <div className="step-item-content">
                  <h3>Verification & Shortlisting</h3>
                  <p>
                    The organizing committee will review your submission and verify Eureka! credentials. Shortlist announcements will be updated on your participant dashboard.
                  </p>
                </div>
              </div>

              <div className="next-step-item">
                <div className="step-badge">3</div>
                <div className="step-item-content">
                  <h3>Prepare for Pitch Day</h3>
                  <p>
                    Format: <strong>2-minute pitch + 3-minute jury Q&A</strong>. Keep your slide deck focused on Problem, Solution, Market, Traction, and Unit Economics.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Print Footer Notice */}
          <div className="print-footer-note print-only">
            <p>This document serves as your official confirmation receipt for RISExEureka! 2026. Please retain a printed or digital copy for registration desk verification on Pitch Day.</p>
            <p className="print-footer-url">RISExEureka! 2026 • E-Cell IIT Bombay</p>
          </div>

          {/* Screen Actions */}
          <div className="success-actions no-print">
            <Button
              variant="primary"
              onClick={() => navigate('/dashboard')}
              icon={<LayoutDashboard size={18} />}
            >
              Go to Participant Dashboard
            </Button>
            <Button
              variant="secondary"
              onClick={() => window.print()}
              icon={<Printer size={18} />}
            >
              Print Confirmation / Save PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Success;
