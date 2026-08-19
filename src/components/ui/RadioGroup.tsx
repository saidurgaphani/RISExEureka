import React from 'react';
import './RadioGroup.css';

interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

interface RadioGroupProps {
  name: string;
  label?: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  layout?: 'vertical' | 'horizontal';
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  label,
  options,
  value,
  onChange,
  error,
  layout = 'vertical',
}) => {
  return (
    <fieldset className={`radio-group ${error ? 'radio-group--error' : ''}`}>
      {label && <legend className="radio-group__label">{label}</legend>}
      <div className={`radio-group__options radio-group__options--${layout}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`radio-option ${value === option.value ? 'radio-option--selected' : ''}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="radio-option__input"
            />
            <span className="radio-option__indicator" />
            <div className="radio-option__content">
              <span className="radio-option__label">{option.label}</span>
              {option.description && (
                <span className="radio-option__description">{option.description}</span>
              )}
            </div>
          </label>
        ))}
      </div>
      {error && <p className="radio-group__error" role="alert">{error}</p>}
    </fieldset>
  );
};
