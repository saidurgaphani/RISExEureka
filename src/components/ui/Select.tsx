import React, { forwardRef, useId } from 'react';
import './Select.css';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  error?: string;
  helperText?: string;
  optional?: boolean;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helperText, optional, options, placeholder, className = '', id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id || generatedId;

    return (
      <div className={`select-field ${error ? 'select-field--error' : ''} ${className}`}>
        {label && (
          <label htmlFor={selectId} className="select-field__label">
            {label}
            {optional && <span className="select-field__optional">Optional</span>}
          </label>
        )}
        <div className="select-field__wrapper">
          <select
            ref={ref}
            id={selectId}
            className="select-field__select"
            aria-invalid={!!error}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="select-field__chevron">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </div>
        {error && <p className="select-field__error" role="alert">{error}</p>}
        {helperText && !error && <p className="select-field__helper">{helperText}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
