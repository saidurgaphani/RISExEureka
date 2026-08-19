import React from 'react';
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from './stepper';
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
    <div className="step-indicator-container">
      <Stepper value={currentStep} onValueChange={onStepClick} className="w-full items-center">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
          const isClickable = Boolean(
            onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep))
          );

          return (
            <StepperItem
              key={step.number}
              step={step.number}
              completed={isCompleted}
              disabled={!isClickable}
              className={index < steps.length - 1 ? '[&:not(:last-child)]:flex-1' : ''}
            >
              <StepperTrigger className="cursor-pointer">
                <StepperIndicator />
                <StepperTitle className="step-indicator-title">
                  {step.label}
                </StepperTitle>
              </StepperTrigger>
              {index < steps.length - 1 && <StepperSeparator />}
            </StepperItem>
          );
        })}
      </Stepper>

      {/* Mobile status */}
      <p className="step-indicator-mobile-status" role="region" aria-live="polite">
        Step {currentStep} of {steps.length}: <strong>{steps[currentStep - 1]?.label}</strong>
      </p>
    </div>
  );
};

export default StepIndicator;
