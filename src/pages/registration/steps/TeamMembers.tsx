import React from 'react';
import { UserCheck } from 'lucide-react';
import { Input } from '../../../components/ui/Input';
import type { TeamMemberData, StepErrors } from '../../../hooks/useRegistration';

interface TeamMembersProps {
  members: TeamMemberData[];
  teamSize: number;
  errors: StepErrors;
  onChange: (members: TeamMemberData[]) => void;
}

export const TeamMembers: React.FC<TeamMembersProps> = ({ members, teamSize, errors, onChange }) => {
  const additionalCount = teamSize - 1;

  const updateMember = (index: number, field: keyof TeamMemberData, value: string) => {
    const updated = [...members];
    if (!updated[index]) {
      updated[index] = { fullName: '', email: '', phone: '' };
    }
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  if (additionalCount === 0) {
    return (
      <div className="step-section">
        <h2 className="step-section__title">Team Members</h2>
        <p className="step-section__subtitle">Additional team member information</p>
        <div className="solo-message">
          <div className="solo-message__icon">
            <UserCheck size={40} />
          </div>
          <p className="solo-message__text">
            You're registering as a solo founder!<br />
            No additional team members needed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="step-section">
      <h2 className="step-section__title">Team Members</h2>
      <p className="step-section__subtitle">
        Add details for {additionalCount === 1 ? 'your team member' : 'your team members'}
      </p>

      <div className="step-fields">
        {Array.from({ length: additionalCount }, (_, i) => {
          const memberNum = i + 2;
          const member = members[i] || { fullName: '', email: '', phone: '' };
          const prefix = `member${memberNum}`;

          return (
            <div key={memberNum} className="member-card">
              <h3 className="member-card__title">Member {memberNum}</h3>
              <div className="step-fields">
                <Input
                  label="Full Name"
                  value={member.fullName}
                  onChange={(e) => updateMember(i, 'fullName', e.target.value)}
                  placeholder={`Member ${memberNum}'s full name`}
                  error={errors[`${prefix}_fullName`]}
                />
                <div className="step-fields__row">
                  <Input
                    label="Email"
                    type="email"
                    value={member.email}
                    onChange={(e) => updateMember(i, 'email', e.target.value)}
                    placeholder="email@example.com"
                    error={errors[`${prefix}_email`]}
                  />
                  <Input
                    label="Phone"
                    type="tel"
                    value={member.phone}
                    onChange={(e) => updateMember(i, 'phone', e.target.value)}
                    placeholder="+91 9XXXXXXXXX"
                    error={errors[`${prefix}_phone`]}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
