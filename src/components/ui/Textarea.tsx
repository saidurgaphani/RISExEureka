import React, { forwardRef, useId, useState } from 'react';
import './Textarea.css';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  optional?: boolean;
  charLimit?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, optional, charLimit, className = '', id, onChange, value, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const [charCount, setCharCount] = useState(() => {
      if (typeof value === 'string') return value.length;
      return 0;
    });

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCharCount(e.target.value.length);
      onChange?.(e);
    };

    const isOverLimit = charLimit ? charCount > charLimit : false;

    return (
      <div className={`textarea-field ${error || isOverLimit ? 'textarea-field--error' : ''} ${className}`}>
        {label && (
          <label htmlFor={textareaId} className="textarea-field__label">
            {label}
            {optional && <span className="textarea-field__optional">Optional</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className="textarea-field__textarea"
          aria-invalid={!!error || isOverLimit}
          onChange={handleChange}
          value={value}
          {...props}
        />
        <div className="textarea-field__footer">
          <div>
            {error && <p className="textarea-field__error" role="alert">{error}</p>}
            {helperText && !error && <p className="textarea-field__helper">{helperText}</p>}
          </div>
          {charLimit && (
            <span className={`textarea-field__count ${isOverLimit ? 'textarea-field__count--over' : ''}`}>
              {charCount}/{charLimit}
            </span>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
