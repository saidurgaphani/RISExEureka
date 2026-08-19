import React from 'react';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import type { StartupInfoData, StepErrors } from '../../../hooks/useRegistration';

interface StartupInfoProps {
  data: StartupInfoData;
  errors: StepErrors;
  onChange: (data: Partial<StartupInfoData>) => void;
}

export const StartupInfo: React.FC<StartupInfoProps> = ({ data, errors, onChange }) => {
  return (
    <div className="step-section">
      <h2 className="step-section__title">Startup Information</h2>
      <p className="step-section__subtitle">
        Pitch details, traction, and links for jury review
      </p>

      <div className="step-fields">
        <Textarea
          label="Problem Statement"
          value={data.problemStatement}
          onChange={(e) => onChange({ problemStatement: e.target.value })}
          placeholder="What specific problem are you solving? Who experiences this problem?"
          charLimit={500}
          error={errors.problemStatement}
          helperText="Max 500 characters"
          required
        />

        <Textarea
          label="Proposed Solution"
          value={data.solution}
          onChange={(e) => onChange({ solution: e.target.value })}
          placeholder="Describe your product or service and how it addresses the problem."
          charLimit={750}
          error={errors.solution}
          helperText="Max 750 characters"
          required
        />

        <Textarea
          label="Target Customers / Market"
          value={data.targetCustomers}
          onChange={(e) => onChange({ targetCustomers: e.target.value })}
          placeholder="Who are your primary users or paying customers? Estimated market size?"
          charLimit={400}
          error={errors.targetCustomers}
          helperText="Max 400 characters"
          required
        />

        <Textarea
          label="USP / Innovation"
          value={data.uspInnovation}
          onChange={(e) => onChange({ uspInnovation: e.target.value })}
          placeholder="What makes your solution unique compared to existing alternatives?"
          charLimit={400}
          error={errors.uspInnovation}
          helperText="Max 400 characters"
          required
        />

        <Input
          label="Business Model / Revenue Stream"
          value={data.businessModel}
          onChange={(e) => onChange({ businessModel: e.target.value })}
          placeholder="e.g. B2B SaaS subscription, Commission on transactions, Freemium"
          error={errors.businessModel}
          required
        />

        <Textarea
          label="Current Traction / Progress"
          value={data.currentTraction}
          onChange={(e) => onChange({ currentTraction: e.target.value })}
          placeholder="e.g. Prototype built, 50 beta users, ₹50k MRR, Letters of Intent (LOIs)"
          optional
        />

        <div className="info-box">
          <p>
            <strong>Pitch Deck & Demo Links:</strong> Provide public links (Google Drive, Dropbox, Loom, Figma, or YouTube). Ensure sharing permissions are set to "Anyone with the link can view".
          </p>
        </div>

        <Input
          label="Pitch Deck URL (Google Drive / SlideShare / PDF Link)"
          type="url"
          value={data.pitchDeckUrl}
          onChange={(e) => onChange({ pitchDeckUrl: e.target.value })}
          placeholder="https://drive.google.com/..."
          optional
        />

        <div className="step-fields__row">
          <Input
            label="Product Demo / Video URL"
            type="url"
            value={data.demoUrl}
            onChange={(e) => onChange({ demoUrl: e.target.value })}
            placeholder="https://youtube.com/... or Loom link"
            optional
          />
          <Input
            label="Startup Website / Landing Page"
            type="url"
            value={data.websiteUrl}
            onChange={(e) => onChange({ websiteUrl: e.target.value })}
            placeholder="https://yourstartup.com"
            optional
          />
        </div>

        <div className="step-fields__row">
          <Input
            label="LinkedIn Page"
            type="url"
            value={data.linkedinUrl}
            onChange={(e) => onChange({ linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/company/..."
            optional
          />
          <Input
            label="Instagram Handle / Profile"
            type="url"
            value={data.instagramUrl}
            onChange={(e) => onChange({ instagramUrl: e.target.value })}
            placeholder="https://instagram.com/..."
            optional
          />
        </div>
      </div>
    </div>
  );
};
