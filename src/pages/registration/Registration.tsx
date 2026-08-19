import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Clock } from 'lucide-react';
import { StepIndicator } from '../../components/ui/StepIndicator';
import { Button } from '../../components/ui/Button';
import { useRegistration } from '../../hooks/useRegistration';
import { TeamDetails } from './steps/TeamDetails';
import { TeamLeader } from './steps/TeamLeader';
import { TeamMembers } from './steps/TeamMembers';
import { StartupInfo } from './steps/StartupInfo';
import { EurekaVerification } from './steps/EurekaVerification';
import './Registration.css';

const STEPS = [
  { number: 1, label: 'Team' },
  { number: 2, label: 'Leader' },
  { number: 3, label: 'Members' },
  { number: 4, label: 'Startup' },
  { number: 5, label: 'Eureka!' },
];

export const Registration: React.FC = () => {
  const navigate = useNavigate();
  const reg = useRegistration();

  // Scroll to top when step changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [reg.currentStep]);

  // Scroll to first error when validation errors occur
  useEffect(() => {
    if (reg.errors && Object.keys(reg.errors).length > 0) {
      setTimeout(() => {
        const firstErrorEl = document.querySelector(
          '.input-field--error, .eureka-field-error, .eureka-decl-item--error, [aria-invalid="true"]'
        );
        if (firstErrorEl) {
          firstErrorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        }
      }, 50);
    }
  }, [reg.errors]);

  if (reg.loading) {
    return (
      <div className="reg-loading">
        <div className="reg-loading__spinner" />
        <p>Loading your application...</p>
      </div>
    );
  }

  if (reg.isDeadlinePassed) {
    return (
      <div className="reg-closed">
        <Clock size={48} />
        <h2>Registrations Closed</h2>
        <p>The registration deadline of 20 August 2026 has passed.</p>
        <Button variant="primary" onClick={() => navigate('/')}>
          Back to Home
        </Button>
      </div>
    );
  }

  const renderStep = () => {
    switch (reg.currentStep) {
      case 1:
        return <TeamDetails data={reg.formData.teamDetails} errors={reg.errors} onChange={(d) => reg.updateFormData('teamDetails', d)} />;
      case 2:
        return <TeamLeader data={reg.formData.teamLeader} errors={reg.errors} onChange={(d) => reg.updateFormData('teamLeader', d)} />;
      case 3:
        return <TeamMembers members={reg.formData.teamMembers} teamSize={reg.formData.teamDetails.teamSize} errors={reg.errors} onChange={reg.updateTeamMembers} />;
      case 4:
        return <StartupInfo data={reg.formData.startupInfo} errors={reg.errors} onChange={(d) => reg.updateFormData('startupInfo', d)} />;
      case 5:
        return <EurekaVerification data={reg.formData.eureka} errors={reg.errors} onChange={(d) => reg.updateFormData('eureka', d)} />;
      default:
        return null;
    }
  };

  return (
    <div className="registration">
      <div className="reg-container">
        {/* Header */}
        <div className="reg-header">
          <div className="reg-header__badge">E-Cell IIT Bombay × RISE</div>
          <h1 className="reg-header__title">Apply to Pitch</h1>
          <p className="reg-header__subtitle">Complete your RISExEureka! application</p>
        </div>

        {/* Step Indicator */}
        <StepIndicator
          steps={STEPS}
          currentStep={reg.currentStep}
          completedSteps={reg.completedSteps}
          onStepClick={reg.goToStep}
        />

        {/* Wizard Main Card */}
        <div className="reg-card">
          {/* Autosave indicator */}
          <div className="reg-autosave">
            {reg.autosaveStatus === 'saving' && <span className="reg-autosave__status">Saving draft...</span>}
            {reg.autosaveStatus === 'saved' && reg.lastSaved && (
              <span className="reg-autosave__status reg-autosave__status--saved">
                <Save size={12} />
                Draft saved {reg.lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            {reg.autosaveStatus === 'error' && (
              <span className="reg-autosave__status reg-autosave__status--error">Save failed</span>
            )}
          </div>

          {/* Step Content */}
          <div className="reg-step-content animate-fade-in-up" key={reg.currentStep}>
            {renderStep()}
          </div>

          {/* Navigation */}
          <div className="reg-nav">
            {/* Top: Primary Action (Continue / Review Application) */}
            <div className="reg-nav__top">
              {reg.currentStep < 5 ? (
                <Button variant="primary" fullWidth onClick={reg.nextStep}>
                  Continue
                </Button>
              ) : (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={async () => {
                    if (reg.validateCurrentStep()) {
                      await reg.saveDraft();
                      navigate('/register/review', { state: { formData: reg.formData } });
                    }
                  }}
                >
                  Review Application
                </Button>
              )}
            </div>

            {/* Bottom Row: Left - Previous, Right - Save Draft */}
            <div className="reg-nav__bottom">
              <div className="reg-nav__bottom-left">
                {reg.currentStep > 1 ? (
                  <Button variant="ghost" onClick={reg.prevStep}>
                    Previous
                  </Button>
                ) : (
                  <div />
                )}
              </div>
              <div className="reg-nav__bottom-right">
                <Button variant="ghost" onClick={() => reg.saveDraft()}>
                  Save Draft
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
