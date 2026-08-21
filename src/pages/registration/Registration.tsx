import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLoadingSkeleton } from '../../components/AuthLoadingSkeleton';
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

const contentVariants: Variants = {
  hidden: { opacity: 0, x: 28 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.32, ease: 'easeOut' } },
  exit: { opacity: 0, x: -28, transition: { duration: 0.18, ease: 'easeIn' } },
};

export const Registration: React.FC = () => {
  const navigate = useNavigate();
  const { appUser } = useAuth();
  const reg = useRegistration();
  const [isNavigating, setIsNavigating] = React.useState(false);

  // Role guard: redirect admin / judge away from participant registration wizard
  useEffect(() => {
    if (appUser?.role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (appUser?.role === 'judge') {
      navigate('/judge', { replace: true });
    }
  }, [appUser, navigate]);

  // Already submitted guard: if this user already submitted an application, go straight to dashboard
  useEffect(() => {
    if (!reg.loading && reg.isSubmitted) {
      navigate('/dashboard', { replace: true });
    }
  }, [reg.loading, reg.isSubmitted, navigate]);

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

  const handleContinue = async () => {
    if (isNavigating) return;

    if (!reg.validateCurrentStep()) {
      return;
    }

    setIsNavigating(true);
    try {
      await Promise.all([
        reg.nextStep(),
        new Promise((resolve) => setTimeout(resolve, 380)),
      ]);
    } finally {
      setIsNavigating(false);
    }
  };

  const handleReview = async () => {
    if (isNavigating) return;

    if (!reg.validateCurrentStep()) {
      return;
    }

    setIsNavigating(true);
    try {
      await Promise.all([
        reg.saveDraft(),
        new Promise((resolve) => setTimeout(resolve, 380)),
      ]);
      navigate('/register/review', { state: { formData: reg.formData } });
    } finally {
      setIsNavigating(false);
    }
  };

  if (reg.loading || reg.isSubmitted || appUser?.role === 'admin' || appUser?.role === 'judge') {
    return <AuthLoadingSkeleton />;
  }

  if (reg.isDeadlinePassed && !reg.teamId) {
    return (
      <div className="reg-closed">
        <Clock size={48} />
        <h2>Registrations Closed</h2>
        <p>The registration deadline of 23 August 2026 has passed, or registrations are currently closed.</p>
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
    <div className={`registration ${isNavigating ? 'registration--navigating' : ''}`}>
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
        />

        {/* Wizard Main Card */}
        <motion.div
          className="reg-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {/* Step Content with AnimatePresence */}
          <div className="reg-step-content-wrap">
            <AnimatePresence mode="wait">
              <motion.div
                key={reg.currentStep}
                variants={contentVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="reg-step-content"
              >
                {renderStep()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation */}
          <div className="reg-nav" style={{ pointerEvents: isNavigating ? 'none' : 'auto' }}>
            {/* Top: Primary Action (Continue / Review Application) */}
            <motion.div
              className="reg-nav__top"
              whileHover={isNavigating ? undefined : { scale: 1.01 }}
              whileTap={isNavigating ? undefined : { scale: 0.99 }}
            >
              {reg.currentStep < 5 ? (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleContinue}
                  loading={isNavigating}
                  disabled={isNavigating}
                >
                  Continue
                </Button>
              ) : (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleReview}
                  loading={isNavigating}
                  disabled={isNavigating}
                >
                  Review Application
                </Button>
              )}
            </motion.div>

            {/* Bottom Row: Left - Previous, Right - Save Draft */}
            <div className="reg-nav__bottom">
              <div className="reg-nav__bottom-left">
                {reg.currentStep > 1 ? (
                  <motion.div
                    whileHover={isNavigating ? undefined : { scale: 1.03 }}
                    whileTap={isNavigating ? undefined : { scale: 0.97 }}
                  >
                    <Button
                      variant="ghost"
                      onClick={reg.prevStep}
                      disabled={isNavigating}
                    >
                      Previous
                    </Button>
                  </motion.div>
                ) : (
                  <div />
                )}
              </div>
              <div className="reg-nav__bottom-right">
                <motion.div
                  whileHover={isNavigating ? undefined : { scale: 1.03 }}
                  whileTap={isNavigating ? undefined : { scale: 0.97 }}
                >
                  <Button
                    variant="ghost"
                    onClick={() => reg.saveDraft()}
                    disabled={isNavigating}
                  >
                    Save Draft
                  </Button>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
