import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Copy, Check, LayoutDashboard } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import './Success.css';

const REQUIRED_NEC_ID = 'NEC2685106';

export const Success: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [copiedNec, setCopiedNec] = useState(false);

  const state = location.state as {
    registrationId?: string;
    teamName?: string;
    eurekaTeamId?: string;
  } | null;

  const registrationId = state?.registrationId || 'RISE-EUR-2026';
  const teamName = state?.teamName || 'Your Team';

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
          <div className="success-icon-wrapper">
            <CheckCircle2 size={64} className="success-icon" />
          </div>

          <h1 className="success-title">Application Submitted!</h1>
          <p className="success-subtitle">
            Congratulations <strong>{teamName}</strong>, your application for RISExEureka! 2026 has been successfully received.
          </p>

          {/* Registration ID Banner */}
          <div className="reg-id-card">
            <span className="reg-id-label">Official Registration ID</span>
            <div className="reg-id-row">
              <span className="reg-id-code">{registrationId}</span>
              <Button
                variant="ghost"
                onClick={copyRegId}
                icon={copied ? <Check size={16} /> : <Copy size={16} />}
              >
                {copied ? 'Copied' : 'Copy ID'}
              </Button>
            </div>
            <p className="reg-id-hint">Save this ID for all event communications and status inquiries.</p>
          </div>

          {/* Next Steps Checklist */}
          <div className="next-steps-section">
            <h2 className="next-steps-title">Next Steps</h2>
            <div className="next-steps-list">
              <div className="next-step-item">
                <div className="step-badge">1</div>
                <div className="step-item-content">
                  <h3>Verify Official Eureka! Registration</h3>
                  <p>
                    Ensure your team is registered on the national Eureka! platform using referral code:
                  </p>
                  <div className="nec-inline-pill">
                    <code>{REQUIRED_NEC_ID}</code>
                    <button onClick={copyNec} className="nec-copy-inline" aria-label="Copy NEC ID">
                      {copiedNec ? <Check size={14} /> : <Copy size={14} />}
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

          {/* Actions */}
          <div className="success-actions">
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
            >
              Print / Save Summary
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
