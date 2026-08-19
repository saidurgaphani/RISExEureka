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
    <div className="step-indicator-wrapper">
      <Stepper value={currentStep} onValueChange={onStepClick} className="w-full items-center">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(step.number);
          const isClickable = Boolean(
            onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep))
          );

          return (
            <StepperItem
              key={step.number}
              step={step.number}
              completed={isCompleted}
              disabled={!isClickable}
              className={index < steps.length - 1 ? 'flex-1' : ''}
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

      {/* Mobile step status label */}
      <div className="step-indicator-mobile-status">
        Step {currentStep} of {steps.length}: <strong>{steps[currentStep - 1]?.label}</strong>
      </div>
    </div>
  );
};

export default StepIndicator;
