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
    <div className="step-indicator-root">
      {/* Desktop Stepper with labels */}
      <div className="step-indicator-desktop">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
          const isCurrent = step.number === currentStep;
          const isClickable = Boolean(
            onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep))
          );

          return (
            <React.Fragment key={step.number}>
              <button
                type="button"
                className={`step-btn ${isCurrent ? 'step-btn--active' : ''} ${
                  isCompleted ? 'step-btn--completed' : ''
                } ${isClickable ? 'step-btn--clickable' : ''}`}
                onClick={() => isClickable && onStepClick?.(step.number)}
                disabled={!isClickable}
              >
                <span className="step-circle">
                  {isCompleted ? (
                    <Check size={14} strokeWidth={2.8} className="step-check" />
                  ) : (
                    <span>{step.number}</span>
                  )}
                </span>
                <span className="step-label">{step.label}</span>
              </button>

              {index < steps.length - 1 && (
                <div
                  className={`step-line ${
                    completedSteps.includes(step.number) || step.number < currentStep
                      ? 'step-line--completed'
                      : ''
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Mobile Optimized Stepper (Circles + Flexible Lines + Text Below) */}
      <div className="step-indicator-mobile">
        <div className="step-indicator-mobile__row">
          {steps.map((step, index) => {
            const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
            const isCurrent = step.number === currentStep;
            const isClickable = Boolean(
              onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep))
            );

            return (
              <React.Fragment key={step.number}>
                <button
                  type="button"
                  className={`step-circle-mobile ${isCurrent ? 'step-circle-mobile--active' : ''} ${
                    isCompleted ? 'step-circle-mobile--completed' : ''
                  } ${isClickable ? 'step-circle-mobile--clickable' : ''}`}
                  onClick={() => isClickable && onStepClick?.(step.number)}
                  disabled={!isClickable}
                  aria-label={`Step ${step.number}: ${step.label}`}
                >
                  {isCompleted ? (
                    <Check size={13} strokeWidth={2.8} />
                  ) : (
                    <span>{step.number}</span>
                  )}
                </button>

                {index < steps.length - 1 && (
                  <div
                    className={`step-line-mobile ${
                      completedSteps.includes(step.number) || step.number < currentStep
                        ? 'step-line-mobile--completed'
                        : ''
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <p className="step-mobile-caption" role="region" aria-live="polite">
          Step {currentStep} of {steps.length}: <strong>{steps[currentStep - 1]?.label}</strong>
        </p>
      </div>
    </div>
  );
};

export default StepIndicator;
