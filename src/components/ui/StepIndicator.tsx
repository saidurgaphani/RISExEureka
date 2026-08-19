import React from 'react';
import { motion } from 'framer-motion';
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
  const progressPercentage = ((currentStep - 1) / Math.max(steps.length - 1, 1)) * 100;

  return (
    <motion.div
      className="modern-stepper-container"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      {/* Steps Row */}
      <div className="modern-stepper-track-wrap">
        <div className="modern-stepper-steps">
          {steps.map((step) => {
            const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
            const isCurrent = step.number === currentStep;
            const isClickable = Boolean(
              onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep))
            );

            return (
              <div
                key={step.number}
                className={`modern-stepper-item ${isCurrent ? 'modern-stepper-item--current' : ''} ${
                  isCompleted ? 'modern-stepper-item--completed' : ''
                } ${isClickable ? 'modern-stepper-item--clickable' : ''}`}
                onClick={() => isClickable && onStepClick?.(step.number)}
              >
                <motion.div
                  className={`modern-stepper-node ${
                    isCompleted
                      ? 'modern-stepper-node--completed'
                      : isCurrent
                      ? 'modern-stepper-node--current'
                      : 'modern-stepper-node--upcoming'
                  }`}
                  whileHover={isClickable ? { scale: 1.12 } : {}}
                  whileTap={isClickable ? { scale: 0.92 } : {}}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                >
                  {isCompleted ? (
                    <Check className="modern-stepper-check-icon" size={13} strokeWidth={3} />
                  ) : (
                    <span className="modern-stepper-num">{step.number}</span>
                  )}
                </motion.div>

                <span
                  className={`modern-stepper-label ${
                    isCurrent ? 'modern-stepper-label--current' : isCompleted ? 'modern-stepper-label--completed' : ''
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Animated Progress Bar */}
        <div className="modern-stepper-bar-bg">
          <motion.div
            className="modern-stepper-bar-fill"
            initial={{ width: '0%' }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
          />
        </div>
      </div>

      {/* Mobile step status summary badge */}
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="modern-stepper-mobile-badge"
      >
        <span>Step {currentStep} of {steps.length}:</span>{' '}
        <strong>{steps[currentStep - 1]?.label}</strong>
      </motion.div>
    </motion.div>
  );
};

export default StepIndicator;
