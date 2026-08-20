import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, CheckCircle, ArrowLeft, Send, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLoadingSkeleton } from '../../components/AuthLoadingSkeleton';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useRegistration } from '../../hooks/useRegistration';
import './Review.css';

export const Review: React.FC = () => {
  const navigate = useNavigate();
  const { appUser } = useAuth();
  const reg = useRegistration();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Role guard
  useEffect(() => {
    if (appUser?.role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (appUser?.role === 'judge') {
      navigate('/judge', { replace: true });
    }
  }, [appUser, navigate]);

  // Already submitted guard
  useEffect(() => {
    if (!reg.loading && reg.isSubmitted) {
      navigate('/dashboard', { replace: true });
    }
  }, [reg.loading, reg.isSubmitted, navigate]);

  // Incomplete form guard — redirect to /register if user hopped directly to /register/review
  useEffect(() => {
    if (!reg.loading && !reg.isSubmitted && !reg.formData.teamDetails.teamName) {
      navigate('/register', { replace: true });
    }
  }, [reg.loading, reg.isSubmitted, reg.formData.teamDetails.teamName, navigate]);

  const formData = reg.formData;

  const handleEdit = (stepNumber: number) => {
    reg.goToStep(stepNumber);
    navigate('/register');
  };

  const handleFinalSubmit = async () => {
    setShowConfirmModal(false);
    setSubmitError(null);

    const res = await reg.submitApplication();
    if (res.success) {
      navigate('/register/success', {
        state: {
          registrationId: res.registrationId,
          teamName: formData.teamDetails.teamName,
          eurekaTeamId: formData.eureka.eurekaTeamId,
          teamLeaderName: formData.teamLeader.fullName,
          teamLeaderEmail: formData.teamLeader.email,
          participantType: formData.teamDetails.participantType,
          startupStage: formData.teamDetails.startupStage,
          startupDomain: formData.teamDetails.startupDomain,
          teamSize: formData.teamDetails.teamSize,
          submittedAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        },
      });
    } else {
      setSubmitError(res.error || 'Submission failed. Please verify all required fields.');
    }
  };

  useEffect(() => {
    if (submitError) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  }, [submitError]);

  if (reg.loading || reg.isSubmitted || !reg.formData.teamDetails.teamName || appUser?.role === 'admin' || appUser?.role === 'judge') {
    return <AuthLoadingSkeleton />;
  }

  return (
    <div className="review-page">
      <div className="container">
        <div className="review-header">
          <Button
            variant="ghost"
            onClick={() => navigate('/register')}
            icon={<ArrowLeft size={16} />}
            className="review-back-btn"
          >
            Back to Application
          </Button>
          <h1 className="review-title">Review Your Application</h1>
          <p className="review-subtitle">
            Please verify all details carefully before final submission.
          </p>
        </div>

        {submitError && (
          <div className="review-error" role="alert">
            <AlertCircle size={18} />
            <span>{submitError}</span>
          </div>
        )}

        <div className="review-sections">
          {/* 1. Team Details */}
          <Card variant="feature" className="review-card">
            <div className="review-card__header">
              <div>
                <span className="review-card__step">Step 01</span>
                <h2 className="review-card__title">Team Details</h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => handleEdit(1)}
                icon={<Edit3 size={14} />}
              >
                Edit
              </Button>
            </div>
            <div className="review-grid">
              <div className="review-field">
                <span className="review-field__label">Team / Startup Name</span>
                <span className="review-field__val">{formData.teamDetails.teamName || '—'}</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Team Size</span>
                <span className="review-field__val">{formData.teamDetails.teamSize} member(s)</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Participant Type</span>
                <span className="review-field__val">
                  {formData.teamDetails.participantType === 'other'
                    ? formData.teamDetails.participantTypeOther
                    : formData.teamDetails.participantType?.replace('_', ' ') || '—'}
                </span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Startup Stage</span>
                <span className="review-field__val">{formData.teamDetails.startupStage || '—'}</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Domain</span>
                <span className="review-field__val">
                  {formData.teamDetails.startupDomain === 'other'
                    ? formData.teamDetails.startupDomainOther
                    : formData.teamDetails.startupDomain?.replace('_', ' ') || '—'}
                </span>
              </div>
            </div>
          </Card>

          {/* 2. Team Leader */}
          <Card variant="feature" className="review-card">
            <div className="review-card__header">
              <div>
                <span className="review-card__step">Step 02</span>
                <h2 className="review-card__title">Team Leader</h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => handleEdit(2)}
                icon={<Edit3 size={14} />}
              >
                Edit
              </Button>
            </div>
            <div className="review-grid">
              <div className="review-field">
                <span className="review-field__label">Full Name</span>
                <span className="review-field__val">{formData.teamLeader.fullName || '—'}</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Email</span>
                <span className="review-field__val">{formData.teamLeader.email || '—'}</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Phone</span>
                <span className="review-field__val">{formData.teamLeader.phone || '—'}</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">College / Organization</span>
                <span className="review-field__val">{formData.teamLeader.college || '—'}</span>
              </div>
              <div className="review-field">
                <span className="review-field__label">Student Status</span>
                <span className="review-field__val">
                  {formData.teamLeader.isStudent ? `Student (${formData.teamLeader.yearOfStudy || 'Enrolled'})` : 'Not a Student'}
                </span>
              </div>
              <div className="review-field">
                <span className="review-field__label">City</span>
                <span className="review-field__val">{formData.teamLeader.city || '—'}</span>
              </div>
              {formData.teamLeader.linkedin && (
                <div className="review-field">
                  <span className="review-field__label">LinkedIn</span>
                  <a
                    href={formData.teamLeader.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="review-field__link"
                  >
                    {formData.teamLeader.linkedin}
                  </a>
                </div>
              )}
            </div>
          </Card>

          {/* 3. Team Members */}
          {formData.teamDetails.teamSize > 1 && (
            <Card variant="feature" className="review-card">
              <div className="review-card__header">
                <div>
                  <span className="review-card__step">Step 03</span>
                  <h2 className="review-card__title">Team Members</h2>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => handleEdit(3)}
                  icon={<Edit3 size={14} />}
                >
                  Edit
                </Button>
              </div>
              <div className="review-members-list">
                {formData.teamMembers.slice(0, formData.teamDetails.teamSize - 1).map((m, idx) => (
                  <div key={idx} className="review-member-item">
                    <h3 className="review-member-title">Member {idx + 2}</h3>
                    <div className="review-grid">
                      <div className="review-field">
                        <span className="review-field__label">Name</span>
                        <span className="review-field__val">{m.fullName || '—'}</span>
                      </div>
                      <div className="review-field">
                        <span className="review-field__label">Email</span>
                        <span className="review-field__val">{m.email || '—'}</span>
                      </div>
                      <div className="review-field">
                        <span className="review-field__label">Phone</span>
                        <span className="review-field__val">{m.phone || '—'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 4. Startup Info */}
          <Card variant="feature" className="review-card">
            <div className="review-card__header">
              <div>
                <span className="review-card__step">Step 04</span>
                <h2 className="review-card__title">Startup Information</h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => handleEdit(4)}
                icon={<Edit3 size={14} />}
              >
                Edit
              </Button>
            </div>
            <div className="review-stack">
              <div className="review-block">
                <span className="review-field__label">Problem Statement</span>
                <p className="review-block__text">{formData.startupInfo.problemStatement || '—'}</p>
              </div>
              <div className="review-block">
                <span className="review-field__label">Proposed Solution</span>
                <p className="review-block__text">{formData.startupInfo.solution || '—'}</p>
              </div>
              <div className="review-block">
                <span className="review-field__label">Target Customers</span>
                <p className="review-block__text">{formData.startupInfo.targetCustomers || '—'}</p>
              </div>
              <div className="review-block">
                <span className="review-field__label">USP / Innovation</span>
                <p className="review-block__text">{formData.startupInfo.uspInnovation || '—'}</p>
              </div>
              <div className="review-block">
                <span className="review-field__label">Business Model</span>
                <p className="review-block__text">{formData.startupInfo.businessModel || '—'}</p>
              </div>
              {formData.startupInfo.currentTraction && (
                <div className="review-block">
                  <span className="review-field__label">Current Traction</span>
                  <p className="review-block__text">{formData.startupInfo.currentTraction}</p>
                </div>
              )}
              {formData.startupInfo.pitchDeckUrl && (
                <div className="review-field">
                  <span className="review-field__label">Pitch Deck</span>
                  <a
                    href={formData.startupInfo.pitchDeckUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="review-field__link"
                  >
                    {formData.startupInfo.pitchDeckUrl}
                  </a>
                </div>
              )}
            </div>
          </Card>

          {/* 5. Eureka Verification */}
          <Card variant="feature" className="review-card">
            <div className="review-card__header">
              <div>
                <span className="review-card__step">Step 05</span>
                <h2 className="review-card__title">Eureka! Verification & Declarations</h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => handleEdit(5)}
                icon={<Edit3 size={14} />}
              >
                Edit
              </Button>
            </div>
            <div className="review-grid">
              <div className="review-field">
                <span className="review-field__label">Registration Status</span>
                <span className="review-field__val">
                  {formData.eureka.registrationStatus === 'registered' ? (
                    <Badge variant="success">Registered</Badge>
                  ) : (
                    <Badge variant="warning">Will register before deadline</Badge>
                  )}
                </span>
              </div>
              {formData.eureka.eurekaTeamId && (
                <div className="review-field">
                  <span className="review-field__label">Eureka! Team ID</span>
                  <span className="review-field__val" style={{ fontFamily: 'monospace' }}>
                    {formData.eureka.eurekaTeamId}
                  </span>
                </div>
              )}
              <div className="review-field">
                <span className="review-field__label">Required NEC Referral Code</span>
                <span className="review-field__val" style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                  NEC2685106
                </span>
              </div>
            </div>
            <div className="review-declarations-summary">
              <div className="review-decl-item">
                {formData.eureka.declarations.infoAccurate ? (
                  <CheckCircle size={16} className="text-success" />
                ) : (
                  <AlertCircle size={16} style={{ color: '#dc2626' }} />
                )}
                <span style={{ color: formData.eureka.declarations.infoAccurate ? 'inherit' : '#dc2626', fontWeight: formData.eureka.declarations.infoAccurate ? 500 : 700 }}>
                  {formData.eureka.declarations.infoAccurate ? 'Information accuracy confirmed' : 'Information accuracy declaration missing (Required)'}
                </span>
              </div>
              <div className="review-decl-item">
                {formData.eureka.declarations.eurekaRegistrationConfirmed ? (
                  <CheckCircle size={16} className="text-success" />
                ) : (
                  <AlertCircle size={16} style={{ color: '#dc2626' }} />
                )}
                <span style={{ color: formData.eureka.declarations.eurekaRegistrationConfirmed ? 'inherit' : '#dc2626', fontWeight: formData.eureka.declarations.eurekaRegistrationConfirmed ? 500 : 700 }}>
                  {formData.eureka.declarations.eurekaRegistrationConfirmed ? 'Eureka! 2026 participation confirmed' : 'Eureka! 2026 participation declaration missing (Required)'}
                </span>
              </div>
              <div className="review-decl-item">
                {formData.eureka.declarations.necRequirementUnderstood ? (
                  <CheckCircle size={16} className="text-success" />
                ) : (
                  <AlertCircle size={16} style={{ color: '#dc2626' }} />
                )}
                <span style={{ color: formData.eureka.declarations.necRequirementUnderstood ? 'inherit' : '#dc2626', fontWeight: formData.eureka.declarations.necRequirementUnderstood ? 500 : 700 }}>
                  {formData.eureka.declarations.necRequirementUnderstood ? 'NEC2685106 mandatory referral acknowledged' : 'NEC2685106 referral declaration missing (Required)'}
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Submit Actions */}
        <div className="review-actions">
          <Button
            variant="ghost"
            onClick={() => navigate('/register')}
            icon={<ArrowLeft size={16} />}
          >
            Edit Form
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const allDecl = formData.eureka.declarations.infoAccurate &&
                formData.eureka.declarations.eurekaRegistrationConfirmed &&
                formData.eureka.declarations.necRequirementUnderstood;
              const hasEureka = formData.eureka.registrationStatus === 'registered' && !!formData.eureka.eurekaTeamId.trim();

              if (!hasEureka) {
                setSubmitError('You must provide your official Eureka! Team ID in Step 5 before submitting.');
                return;
              }
              if (!allDecl) {
                setSubmitError('All 3 participant declarations in Step 5 must be reviewed and confirmed before submitting.');
                return;
              }
              setShowConfirmModal(true);
            }}
            icon={<Send size={16} />}
            loading={reg.loading}
          >
            Submit Application
          </Button>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Confirm Application Submission"
        size="md"
        actions={
          <>
            <Button variant="ghost" onClick={() => setShowConfirmModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleFinalSubmit} loading={reg.loading}>
              Yes, Submit Application
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--color-charcoal)', lineHeight: 1.6, marginBottom: 'var(--spacing-md)' }}>
          Are you sure you want to submit your application for <strong>{formData.teamDetails.teamName || 'your team'}</strong>?
        </p>
        <p style={{ color: 'var(--color-steel)', fontSize: 'var(--font-size-body-sm)' }}>
          Once submitted, your application will be assigned a unique Registration ID (<code>RISE-EUR-XXXX</code>) and locked for organizer review and Eureka! verification.
        </p>
      </Modal>
    </div>
  );
};
