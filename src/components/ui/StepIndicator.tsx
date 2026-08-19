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
}) => {
  return (
    <div className="unified-stepper-root" aria-label="Registration Progress">
      <div className="unified-stepper-track">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
          const isCurrent = step.number === currentStep;

          return (
            <React.Fragment key={step.number}>
              <div
                className={`unified-step-item ${isCurrent ? 'unified-step-item--current' : ''} ${
                  isCompleted ? 'unified-step-item--completed' : ''
                }`}
              >
                <div className="unified-step-circle">
                  {isCompleted ? (
                    <Check size={14} strokeWidth={2.8} className="unified-step-check" />
                  ) : (
                    <span>{step.number}</span>
                  )}
                </div>
                <span className="unified-step-label">{step.label}</span>
              </div>

              {index < steps.length - 1 && (
                <div
                  className={`unified-step-line ${
                    completedSteps.includes(step.number) || step.number < currentStep
                      ? 'unified-step-line--completed'
                      : ''
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default StepIndicator;
