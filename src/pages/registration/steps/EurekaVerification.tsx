import React, { useState } from 'react';
import { Copy, Check, AlertTriangle, ShieldCheck, Sparkles, ExternalLink, Info } from 'lucide-react';
import { Input } from '../../../components/ui/Input';
import { EurekaHeroBrand } from '../../../components/ui/EurekaLogo';
import type { EurekaData, StepErrors } from '../../../hooks/useRegistration';

interface EurekaVerificationProps {
  data: EurekaData;
  errors: StepErrors;
  onChange: (data: Partial<EurekaData>) => void;
}

const REQUIRED_NEC_ID = 'NEC2685106';
const EUREKA_PORTAL_URL = 'https://www.ecell.in/eureka';

export const EurekaVerification: React.FC<EurekaVerificationProps> = ({
  data,
  errors,
  onChange,
}) => {
  const [copied, setCopied] = useState(false);

  const copyNecId = async () => {
    await navigator.clipboard.writeText(REQUIRED_NEC_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const updateDeclaration = (key: keyof EurekaData['declarations'], val: boolean) => {
    onChange({
      declarations: {
        ...data.declarations,
        [key]: val,
      },
    });
  };

  return (
    <div className="step-section eureka-step">
      {/* Header Badge */}
      <div className="eureka-step__brand-badge">
        <div className="eureka-step__brand-wrapper">
          <EurekaHeroBrand className="eureka-step__brand-logo" />
        </div>
      </div>

      <h2 className="step-section__title">Eureka! Verification & Declaration</h2>
      <p className="step-section__subtitle">
        Link your Eureka! registration and confirm your participation commitment
      </p>

      {/* Mandatory NEC Callout Banner */}
      <div className="eureka-nec-card">
        <div className="eureka-nec-card__header">
          <div className="eureka-nec-card__title-wrap">
            <Sparkles size={16} className="eureka-nec-card__sparkle" />
            <span className="eureka-nec-card__label">Mandatory Eureka! Referral Code</span>
          </div>
          <span className="eureka-nec-card__tag">Required for RISE</span>
        </div>

        <div className="eureka-nec-card__action-row">
          <div className="eureka-nec-card__code-pill">
            <span className="eureka-nec-card__code">{REQUIRED_NEC_ID}</span>
          </div>
          <button
            type="button"
            className={`eureka-nec-card__copy-btn ${copied ? 'eureka-nec-card__copy-btn--copied' : ''}`}
            onClick={copyNecId}
          >
            {copied ? (
              <>
                <Check size={16} />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy size={16} />
                <span>Copy Referral Code</span>
              </>
            )}
          </button>
        </div>

        <p className="eureka-nec-card__instructions">
          <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>You must enter this code in the <strong>Referral ID</strong> field when registering on the official IIT Bombay Eureka! portal.</span>
        </p>
      </div>

      {/* Eureka! Registration Status Selection */}
      <div className="eureka-field-group">
        <label className="eureka-field-group__label">
          Have you registered on the official Eureka! 2026 platform?
          <span className="eureka-required-mark">*</span>
        </label>

        <div className="eureka-options-grid">
          <label
            className={`eureka-option-card ${data.registrationStatus === 'registered' ? 'eureka-option-card--active' : ''}`}
          >
            <input
              type="radio"
              name="eureka_registration_status"
              value="registered"
              checked={data.registrationStatus === 'registered'}
              onChange={() => onChange({ registrationStatus: 'registered' })}
              className="eureka-option-card__radio"
            />
            <div className="eureka-option-card__content">
              <div className="eureka-option-card__header">
                <span className="eureka-option-card__indicator" />
                <span className="eureka-option-card__title">Yes, already registered</span>
              </div>
              <p className="eureka-option-card__desc">
                I have already created my team account on the official Eureka! platform and have my Team ID.
              </p>
            </div>
          </label>

          <label
            className={`eureka-option-card ${data.registrationStatus === 'will_register' ? 'eureka-option-card--active' : ''}`}
          >
            <input
              type="radio"
              name="eureka_registration_status"
              value="will_register"
              checked={data.registrationStatus === 'will_register'}
              onChange={() => onChange({ registrationStatus: 'will_register' })}
              className="eureka-option-card__radio"
            />
            <div className="eureka-option-card__content">
              <div className="eureka-option-card__header">
                <span className="eureka-option-card__indicator" />
                <span className="eureka-option-card__title">No, not registered yet</span>
              </div>
              <p className="eureka-option-card__desc">
                I need to register on the official Eureka! portal now to get my Team ID.
              </p>
            </div>
          </label>
        </div>

        {errors.registrationStatus && (
          <div className="eureka-unregistered-error animate-fade-in-up" style={{ marginTop: '12px' }}>
            <p className="eureka-field-error" role="alert">{errors.registrationStatus}</p>
          </div>
        )}
      </div>

      {/* Immediate Registration Notice (When "No" / will_register is selected) */}
      {data.registrationStatus === 'will_register' && (
        <div className="eureka-must-register-box animate-fade-in-up">
          <div className="eureka-must-register-box__header">
            <AlertTriangle size={18} className="eureka-must-register-box__icon" />
            <span className="eureka-must-register-box__title">Immediate Action Required to Complete Application</span>
          </div>

          <p className="eureka-must-register-box__text">
            To finish and submit your RISExEureka! application, you must complete your team registration on the official Eureka! platform right now:
          </p>

          <div className="eureka-must-register-steps">
            <div className="eureka-step-row">
              <span className="eureka-step-num">1</span>
              <span>Copy referral code: <strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>{REQUIRED_NEC_ID}</strong></span>
            </div>
            <div className="eureka-step-row">
              <span className="eureka-step-num">2</span>
              <span>Open the official Eureka! portal and complete your team registration form</span>
            </div>
            <div className="eureka-step-row">
              <span className="eureka-step-num">3</span>
              <span>Receive your <strong>Eureka! Team ID</strong> (from email / dashboard)</span>
            </div>
            <div className="eureka-step-row">
              <span className="eureka-step-num">4</span>
              <span>Return here, switch selection to <strong>"Yes, already registered"</strong>, and enter your Team ID to complete your application</span>
            </div>
          </div>

          <div className="eureka-must-register-actions">
            <a
              href={EUREKA_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="eureka-portal-link-btn"
            >
              <span>Register on Official Eureka! Portal</span>
              <ExternalLink size={16} />
            </a>
          </div>

          <div className="eureka-must-register-footer">
            <Info size={14} />
            <span>Your RISExEureka! draft is automatically saved. Once you obtain your Eureka! Team ID, come back here to submit.</span>
          </div>
        </div>
      )}

      {/* Conditional Eureka Team ID Input (When "Yes" is selected - Mandatory) */}
      {data.registrationStatus === 'registered' && (
        <div className="eureka-conditional-input animate-fade-in-up">
          <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>
              Eureka! Registration ID is Mandatory
            </span>
            <span style={{ fontSize: '0.6875rem', fontWeight: 700, background: '#fef2f2', color: '#dc2626', padding: '1px 6px', borderRadius: '4px', border: '1px solid #fecaca' }}>
              Required
            </span>
          </div>
          <Input
            label="Eureka! Team / Registration ID"
            placeholder="e.g. EUR-2026-XXXX or Team ID"
            value={data.eurekaTeamId}
            onChange={(e) => onChange({ eurekaTeamId: e.target.value })}
            required
            helperText="Enter the exact Team ID provided in your official Eureka! confirmation email or account profile."
            error={errors.eurekaTeamId}
          />
        </div>
      )}

      {/* Declarations Section */}
      <div className="eureka-declarations-card">
        <div className="eureka-declarations-card__header">
          <div className="eureka-declarations-card__icon-wrap">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h3 className="eureka-declarations-card__title">Participant Declarations</h3>
            <p className="eureka-declarations-card__subtitle">
              Review and confirm all 3 required statements below before submitting
            </p>
          </div>
        </div>

        <div className="eureka-declarations-list">
          {/* Declaration 1 */}
          <label
            className={`eureka-decl-item ${data.declarations.infoAccurate ? 'eureka-decl-item--checked' : ''} ${errors.infoAccurate ? 'eureka-decl-item--error' : ''}`}
          >
            <div className="eureka-decl-item__checkbox-wrap">
              <input
                type="checkbox"
                checked={data.declarations.infoAccurate}
                onChange={(e) => updateDeclaration('infoAccurate', e.target.checked)}
                className="eureka-decl-item__native-checkbox"
              />
              <div className="eureka-decl-item__custom-box">
                {data.declarations.infoAccurate && <Check size={13} strokeWidth={3} />}
              </div>
            </div>
            <div className="eureka-decl-item__text-wrap">
              <div className="eureka-decl-item__headline">
                <span>Accurate & Truthful Information</span>
                <span className="eureka-decl-item__badge">Required</span>
              </div>
              <p className="eureka-decl-item__description">
                I declare that all details, startup information, team member records, and traction metrics submitted in this application are accurate and truthful.
              </p>
            </div>
          </label>
          {errors.infoAccurate && <p className="eureka-field-error">{errors.infoAccurate}</p>}

          {/* Declaration 2 */}
          <label
            className={`eureka-decl-item ${data.declarations.eurekaRegistrationConfirmed ? 'eureka-decl-item--checked' : ''} ${errors.eurekaRegistrationConfirmed ? 'eureka-decl-item--error' : ''}`}
          >
            <div className="eureka-decl-item__checkbox-wrap">
              <input
                type="checkbox"
                checked={data.declarations.eurekaRegistrationConfirmed}
                onChange={(e) => updateDeclaration('eurekaRegistrationConfirmed', e.target.checked)}
                className="eureka-decl-item__native-checkbox"
              />
              <div className="eureka-decl-item__custom-box">
                {data.declarations.eurekaRegistrationConfirmed && <Check size={13} strokeWidth={3} />}
              </div>
            </div>
            <div className="eureka-decl-item__text-wrap">
              <div className="eureka-decl-item__headline">
                <span>Eureka! 2026 Portal Registration</span>
                <span className="eureka-decl-item__badge">Required</span>
              </div>
              <p className="eureka-decl-item__description">
                I confirm that our team is currently registered on the official Eureka! portal and has provided our valid Team ID.
              </p>
            </div>
          </label>
          {errors.eurekaRegistrationConfirmed && <p className="eureka-field-error">{errors.eurekaRegistrationConfirmed}</p>}

          {/* Declaration 3 */}
          <label
            className={`eureka-decl-item ${data.declarations.necRequirementUnderstood ? 'eureka-decl-item--checked' : ''} ${errors.necRequirementUnderstood ? 'eureka-decl-item--error' : ''}`}
          >
            <div className="eureka-decl-item__checkbox-wrap">
              <input
                type="checkbox"
                checked={data.declarations.necRequirementUnderstood}
                onChange={(e) => updateDeclaration('necRequirementUnderstood', e.target.checked)}
                className="eureka-decl-item__native-checkbox"
              />
              <div className="eureka-decl-item__custom-box">
                {data.declarations.necRequirementUnderstood && <Check size={13} strokeWidth={3} />}
              </div>
            </div>
            <div className="eureka-decl-item__text-wrap">
              <div className="eureka-decl-item__headline">
                <span>Referral Code Requirement</span>
                <span className="eureka-decl-item__badge">Required</span>
              </div>
              <p className="eureka-decl-item__description">
                I understand that using referral code <strong>NEC2685106</strong> is strictly mandatory for campus qualification and fast-track eligibility.
              </p>
            </div>
          </label>
          {errors.necRequirementUnderstood && <p className="eureka-field-error">{errors.necRequirementUnderstood}</p>}
        </div>
      </div>
    </div>
  );
};

export default EurekaVerification;
