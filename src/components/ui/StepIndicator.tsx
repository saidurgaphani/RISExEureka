import React from 'react';
import { Check } from 'lucide-react';
import './StepIndicator.css';

interface Step {
  number: number;
  label: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number;
  completedSteps: number[];
  onStepClick?: (step: number) => void;
}

export const StepIndicator: React.FC<StepIndicatorProps> = ({
  steps,
  currentStep,
  completedSteps,
  onStepClick,
}) => {
  return (
    <>
      {/* Desktop step indicator */}
      <nav className="step-indicator step-indicator--desktop" aria-label="Registration progress">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(step.number);
          const isCurrent = currentStep === step.number;
          const isClickable = onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep));

          return (
            <React.Fragment key={step.number}>
              {index > 0 && (
                <div className={`step-indicator__connector ${isCompleted || isCurrent ? 'step-indicator__connector--active' : ''}`} />
              )}
              <button
                className={`step-indicator__step ${isCurrent ? 'step-indicator__step--current' : ''} ${isCompleted ? 'step-indicator__step--completed' : ''}`}
                onClick={() => isClickable && onStepClick?.(step.number)}
                disabled={!isClickable}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="step-indicator__circle">
                  {isCompleted ? <Check size={14} /> : (
                    <span className="step-indicator__number">{String(step.number).padStart(2, '0')}</span>
                  )}
                </span>
                <span className="step-indicator__label">{step.label}</span>
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Mobile compact progress */}
      <nav className="step-indicator step-indicator--mobile" aria-label="Registration progress">
        <div className="step-indicator__mobile-bar">
          <div
            className="step-indicator__mobile-fill"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />
        </div>
        <p className="step-indicator__mobile-label">
          Step {currentStep} of {steps.length}: <strong>{steps[currentStep - 1]?.label}</strong>
        </p>
      </nav>
    </>
  );
};

export default StepIndicator;
