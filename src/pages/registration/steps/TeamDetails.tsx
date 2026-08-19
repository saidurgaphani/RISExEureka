import React from 'react';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { RadioGroup } from '../../../components/ui/RadioGroup';
import type { TeamDetailsData, StepErrors } from '../../../hooks/useRegistration';

interface TeamDetailsProps {
  data: TeamDetailsData;
  errors: StepErrors;
  onChange: (data: Partial<TeamDetailsData>) => void;
}

const TEAM_SIZES = [
  { value: '1', label: '1 — Solo Founder' },
  { value: '2', label: '2 Members' },
  { value: '3', label: '3 Members (Max)' },
];

const PARTICIPANT_TYPES = [
  { value: 'student_startup', label: 'Student Startup', description: 'Currently enrolled student with a startup idea' },
  { value: 'existing_startup', label: 'Existing Startup', description: 'Already operating venture seeking growth' },
  { value: 'other', label: 'Other', description: 'Other type of participant' },
];

const STAGES = [
  { value: 'idea', label: 'Idea Stage' },
  { value: 'prototype', label: 'Prototype' },
  { value: 'mvp', label: 'MVP (Minimum Viable Product)' },
  { value: 'early_revenue', label: 'Early Revenue' },
  { value: 'growth', label: 'Growth Stage' },
];

const DOMAINS = [
  { value: 'ai_ml', label: 'AI / Machine Learning' },
  { value: 'fintech', label: 'FinTech' },
  { value: 'healthtech', label: 'HealthTech' },
  { value: 'edtech', label: 'EdTech' },
  { value: 'agritech', label: 'AgriTech' },
  { value: 'sustainability', label: 'Sustainability / CleanTech' },
  { value: 'ecommerce', label: 'E-Commerce / D2C' },
  { value: 'saas', label: 'SaaS' },
  { value: 'social_impact', label: 'Social Impact' },
  { value: 'other', label: 'Other' },
];

export const TeamDetails: React.FC<TeamDetailsProps> = ({ data, errors, onChange }) => {
  return (
    <div className="step-section">
      <h2 className="step-section__title">Team Details</h2>
      <p className="step-section__subtitle">Tell us about your team and startup focus</p>

      <div className="step-fields">
        <Input
          label="Team / Startup Name"
          value={data.teamName}
          onChange={(e) => onChange({ teamName: e.target.value })}
          placeholder="Enter your team or startup name"
          error={errors.teamName}
        />

        <Select
          label="Team Size"
          options={TEAM_SIZES}
          value={String(data.teamSize)}
          onChange={(e) => onChange({ teamSize: Number(e.target.value) })}
        />

        <RadioGroup
          name="participantType"
          label="Participant Type"
          options={PARTICIPANT_TYPES}
          value={data.participantType}
          onChange={(v) => onChange({ participantType: v as TeamDetailsData['participantType'] })}
          error={errors.participantType}
        />

        {data.participantType === 'other' && (
          <div className="step-conditional">
            <Input
              label="Specify Participant Type"
              value={data.participantTypeOther}
              onChange={(e) => onChange({ participantTypeOther: e.target.value })}
              placeholder="Describe your participant type"
              error={errors.participantTypeOther}
            />
          </div>
        )}

        <Select
          label="Startup Stage"
          options={STAGES}
          placeholder="Select your startup stage"
          value={data.startupStage}
          onChange={(e) => onChange({ startupStage: e.target.value as TeamDetailsData['startupStage'] })}
          error={errors.startupStage}
        />

        <Select
          label="Startup Domain"
          options={DOMAINS}
          placeholder="Select your startup domain"
          value={data.startupDomain}
          onChange={(e) => onChange({ startupDomain: e.target.value as TeamDetailsData['startupDomain'] })}
          error={errors.startupDomain}
        />

        {data.startupDomain === 'other' && (
          <div className="step-conditional">
            <Input
              label="Specify Startup Domain"
              value={data.startupDomainOther}
              onChange={(e) => onChange({ startupDomainOther: e.target.value })}
              placeholder="Describe your startup domain"
              error={errors.startupDomainOther}
            />
          </div>
        )}
      </div>
    </div>
  );
};
