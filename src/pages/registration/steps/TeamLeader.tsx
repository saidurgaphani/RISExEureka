import React, { useEffect } from 'react';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { RadioGroup } from '../../../components/ui/RadioGroup';
import { useAuth } from '../../../contexts/AuthContext';
import type { TeamLeaderData, StepErrors } from '../../../hooks/useRegistration';

interface TeamLeaderProps {
  data: TeamLeaderData;
  errors: StepErrors;
  onChange: (data: Partial<TeamLeaderData>) => void;
}

const YEAR_OPTIONS = [
  { value: '1st', label: '1st Year' },
  { value: '2nd', label: '2nd Year' },
  { value: '3rd', label: '3rd Year' },
  { value: '4th', label: '4th Year' },
  { value: 'pg1', label: 'PG 1st Year' },
  { value: 'pg2', label: 'PG 2nd Year' },
  { value: 'phd', label: 'PhD' },
  { value: 'alumni', label: 'Recent Graduate / Alumni' },
];

const STUDENT_OPTIONS = [
  { value: 'true', label: 'Yes, currently enrolled' },
  { value: 'false', label: 'No, not a student' },
];

export const TeamLeader: React.FC<TeamLeaderProps> = ({ data, errors, onChange }) => {
  const { user } = useAuth();

  useEffect(() => {
    if (user?.email && (!data.email || data.email !== user.email)) {
      onChange({ email: user.email });
    }
  }, [user?.email, data.email, onChange]);

  return (
    <div className="step-section">
      <h2 className="step-section__title">Team Leader</h2>
      <p className="step-section__subtitle">Primary contact and team lead details</p>

      <div className="step-fields">
        <Input
          label="Full Name"
          value={data.fullName}
          onChange={(e) => onChange({ fullName: e.target.value })}
          placeholder="Your full name"
          error={errors.fullName}
        />

        <div className="step-fields__row">
          <Input
            label="Email Address (Registered Account)"
            type="email"
            value={user?.email || data.email || ''}
            disabled
            helperText="Locked to your registered login account and cannot be modified."
            error={errors.email}
          />
          <Input
            label="Phone"
            type="tel"
            value={data.phone}
            onChange={(e) => onChange({ phone: e.target.value })}
            placeholder="+91 9XXXXXXXXX"
            error={errors.phone}
          />
        </div>

        <Input
          label="College / Organization"
          value={data.college}
          onChange={(e) => onChange({ college: e.target.value })}
          placeholder="Your college or organization"
          error={errors.college}
        />

        <RadioGroup
          name="isStudent"
          label="Are you a student?"
          options={STUDENT_OPTIONS}
          value={data.isStudent === null ? '' : String(data.isStudent)}
          onChange={(v) => onChange({ isStudent: v === 'true' })}
          error={errors.isStudent}
          layout="horizontal"
        />

        {data.isStudent && (
          <div className="step-conditional">
            <Select
              label="Year of Study"
              options={YEAR_OPTIONS}
              placeholder="Select your year"
              value={data.yearOfStudy}
              onChange={(e) => onChange({ yearOfStudy: e.target.value })}
              error={errors.yearOfStudy}
            />
          </div>
        )}

        <Input
          label="City"
          value={data.city}
          onChange={(e) => onChange({ city: e.target.value })}
          placeholder="Your city"
          error={errors.city}
        />

        <Input
          label="LinkedIn Profile"
          type="url"
          value={data.linkedin}
          onChange={(e) => onChange({ linkedin: e.target.value })}
          placeholder="https://linkedin.com/in/yourprofile"
          optional
        />
      </div>
    </div>
  );
};
