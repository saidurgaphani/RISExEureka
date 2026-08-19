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
      className="modern-stepper"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Steps Row */}
      <div className="modern-stepper__steps-row">
        {steps.map((step) => {
          const isCompleted = completedSteps.includes(step.number) || step.number < currentStep;
          const isCurrent = step.number === currentStep;
          const isClickable = Boolean(
            onStepClick && (isCompleted || step.number <= Math.max(...completedSteps, currentStep))
          );

          return (
            <motion.div
              key={step.number}
              className={`modern-stepper__col ${isClickable ? 'modern-stepper__col--clickable' : ''}`}
              whileHover={isClickable ? { scale: 1.08 } : undefined}
              whileTap={isClickable ? { scale: 0.94 } : undefined}
              onClick={() => isClickable && onStepClick?.(step.number)}
            >
              {/* Numbered Step Circle */}
              <motion.div
                className={`modern-stepper__circle ${
                  isCompleted
                    ? 'modern-stepper__circle--completed'
                    : isCurrent
                    ? 'modern-stepper__circle--current'
                    : 'modern-stepper__circle--upcoming'
                }`}
                transition={{ duration: 0.25 }}
              >
                {isCompleted ? (
                  <Check size={14} strokeWidth={2.8} className="modern-stepper__check" />
                ) : (
                  <span className="modern-stepper__number">{step.number}</span>
                )}
              </motion.div>

              {/* Step Label */}
              <span
                className={`modern-stepper__title ${
                  isCurrent
                    ? 'modern-stepper__title--current'
                    : isCompleted
                    ? 'modern-stepper__title--completed'
                    : 'modern-stepper__title--upcoming'
                }`}
              >
                {step.label}
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Progress Track Bar */}
      <div className="modern-stepper__progress-track">
        <motion.div
          className="modern-stepper__progress-fill"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercentage}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />
      </div>

      {/* Step description text */}
      <motion.div
        key={currentStep}
        className="modern-stepper__status-text"
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        Step {currentStep} of {steps.length}: <strong>{steps[currentStep - 1]?.label}</strong>
      </motion.div>
    </motion.div>
  );
};

export default StepIndicator;
