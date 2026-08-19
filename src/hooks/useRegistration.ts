import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type {
  ParticipantType, StartupStage, StartupDomain,
  EurekaRegistrationStatus, ApplicationStatus,
} from '../lib/database.types';

/* -------------------------------------------------------------------------
   Form Data Shape
   ------------------------------------------------------------------------- */
export interface TeamDetailsData {
  teamName: string;
  teamSize: number;
  participantType: ParticipantType | '';
  participantTypeOther: string;
  startupStage: StartupStage | '';
  startupDomain: StartupDomain | '';
  startupDomainOther: string;
}

export interface TeamLeaderData {
  fullName: string;
  email: string;
  phone: string;
  college: string;
  isStudent: boolean | null;
  yearOfStudy: string;
  city: string;
  linkedin: string;
}

export interface TeamMemberData {
  fullName: string;
  email: string;
  phone: string;
}

export interface StartupInfoData {
  problemStatement: string;
  solution: string;
  targetCustomers: string;
  uspInnovation: string;
  currentTraction: string;
  businessModel: string;
  pitchDeckUrl: string;
  websiteUrl: string;
  linkedinUrl: string;
  instagramUrl: string;
  demoUrl: string;
}

export interface EurekaData {
  registrationStatus: EurekaRegistrationStatus | '';
  eurekaTeamId: string;
  necConfirmed: boolean;
  proofFile: File | null;
  proofUrl: string;
  declarations: {
    infoAccurate: boolean;
    eurekaRegistrationConfirmed: boolean;
    necRequirementUnderstood: boolean;
  };
}

export interface RegistrationFormData {
  teamDetails: TeamDetailsData;
  teamLeader: TeamLeaderData;
  teamMembers: TeamMemberData[];
  startupInfo: StartupInfoData;
  eureka: EurekaData;
}

const initialFormData: RegistrationFormData = {
  teamDetails: {
    teamName: '',
    teamSize: 1,
    participantType: '',
    participantTypeOther: '',
    startupStage: '',
    startupDomain: '',
    startupDomainOther: '',
  },
  teamLeader: {
    fullName: '',
    email: '',
    phone: '',
    college: '',
    isStudent: null,
    yearOfStudy: '',
    city: '',
    linkedin: '',
  },
  teamMembers: [],
  startupInfo: {
    problemStatement: '',
    solution: '',
    targetCustomers: '',
    uspInnovation: '',
    currentTraction: '',
    businessModel: '',
    pitchDeckUrl: '',
    websiteUrl: '',
    linkedinUrl: '',
    instagramUrl: '',
    demoUrl: '',
  },
  eureka: {
    registrationStatus: '',
    eurekaTeamId: '',
    necConfirmed: false,
    proofFile: null,
    proofUrl: '',
    declarations: {
      infoAccurate: false,
      eurekaRegistrationConfirmed: false,
      necRequirementUnderstood: false,
    },
  },
};

/* -------------------------------------------------------------------------
   Validation
   ------------------------------------------------------------------------- */
export interface StepErrors {
  [key: string]: string;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[\d\s+\-()]{7,15}$/;

export function validateStep1(data: TeamDetailsData): StepErrors {
  const errors: StepErrors = {};
  if (!data.teamName.trim()) errors.teamName = 'Team name is required';
  if (data.teamName.trim().length > 100) errors.teamName = 'Team name is too long';
  if (!data.participantType) errors.participantType = 'Select a participant type';
  if (data.participantType === 'other' && !data.participantTypeOther.trim())
    errors.participantTypeOther = 'Please specify your participant type';
  if (!data.startupStage) errors.startupStage = 'Select a startup stage';
  if (!data.startupDomain) errors.startupDomain = 'Select a startup domain';
  if (data.startupDomain === 'other' && !data.startupDomainOther.trim())
    errors.startupDomainOther = 'Please specify your startup domain';
  return errors;
}

export function validateStep2(data: TeamLeaderData): StepErrors {
  const errors: StepErrors = {};
  if (!data.fullName.trim()) errors.fullName = 'Full name is required';
  if (!data.email.trim()) errors.email = 'Email is required';
  else if (!emailRegex.test(data.email)) errors.email = 'Invalid email format';
  if (!data.phone.trim()) errors.phone = 'Phone number is required';
  else if (!phoneRegex.test(data.phone)) errors.phone = 'Invalid phone number';
  if (!data.college.trim()) errors.college = 'College/Organization is required';
  if (data.isStudent === null) errors.isStudent = 'Please select your student status';
  if (data.isStudent && !data.yearOfStudy) errors.yearOfStudy = 'Select your year of study';
  if (!data.city.trim()) errors.city = 'City is required';
  return errors;
}

export function validateStep3(members: TeamMemberData[], teamSize: number, leaderEmail: string): StepErrors {
  const errors: StepErrors = {};
  const emails = [leaderEmail.toLowerCase()];

  for (let i = 0; i < teamSize - 1; i++) {
    const member = members[i];
    if (!member) continue;
    const prefix = `member${i + 2}`;
    if (!member.fullName.trim()) errors[`${prefix}_fullName`] = 'Full name is required';
    if (!member.email.trim()) errors[`${prefix}_email`] = 'Email is required';
    else if (!emailRegex.test(member.email)) errors[`${prefix}_email`] = 'Invalid email format';
    else if (emails.includes(member.email.toLowerCase())) errors[`${prefix}_email`] = 'Duplicate email address';
    else emails.push(member.email.toLowerCase());
    if (!member.phone.trim()) errors[`${prefix}_phone`] = 'Phone number is required';
    else if (!phoneRegex.test(member.phone)) errors[`${prefix}_phone`] = 'Invalid phone number';
  }

  return errors;
}

export function validateStep4(data: StartupInfoData): StepErrors {
  const errors: StepErrors = {};
  if (!data.problemStatement.trim()) errors.problemStatement = 'Problem statement is required';
  if (data.problemStatement.length > 500) errors.problemStatement = 'Maximum 500 characters';
  if (!data.solution.trim()) errors.solution = 'Solution is required';
  if (data.solution.length > 750) errors.solution = 'Maximum 750 characters';
  if (!data.targetCustomers.trim()) errors.targetCustomers = 'Target customers is required';
  if (data.targetCustomers.length > 400) errors.targetCustomers = 'Maximum 400 characters';
  if (!data.uspInnovation.trim()) errors.uspInnovation = 'USP / Innovation is required';
  if (data.uspInnovation.length > 400) errors.uspInnovation = 'Maximum 400 characters';
  if (!data.businessModel.trim()) errors.businessModel = 'Business model is required';
  return errors;
}

export function validateStep5(data: EurekaData): StepErrors {
  const errors: StepErrors = {};
  if (!data.registrationStatus) {
    errors.registrationStatus = 'Please select whether you are registered on Eureka!';
  } else if (data.registrationStatus === 'will_register') {
    errors.registrationStatus = 'You must register on the official Eureka! portal now and provide your Eureka! Team ID to complete and submit your application.';
  } else if (data.registrationStatus === 'registered') {
    if (!data.eurekaTeamId.trim()) {
      errors.eurekaTeamId = 'Eureka! Team / Registration ID is mandatory to complete application';
    }
  }

  if (!data.declarations.infoAccurate) errors.infoAccurate = 'You must confirm the accuracy of your information';
  if (!data.declarations.eurekaRegistrationConfirmed) errors.eurekaRegistrationConfirmed = 'You must confirm Eureka! registration';
  if (!data.declarations.necRequirementUnderstood) errors.necRequirementUnderstood = 'You must acknowledge the NEC requirement';
  return errors;
}

/* -------------------------------------------------------------------------
   Hook
   ------------------------------------------------------------------------- */
type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useRegistration() {
  const { user } = useAuth();
  const [formData, setFormData] = useState<RegistrationFormData>(initialFormData);
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<StepErrors>({});
  const [loading, setLoading] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>('idle');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [isDeadlinePassed, setIsDeadlinePassed] = useState(false);

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch event and check deadline
  useEffect(() => {
    const fetchEvent = async () => {
      const { data } = await supabase
        .from('events')
        .select('*')
        .eq('is_active', true)
        .single();

      if (data) {
        setEventId(data.id);
        const deadline = new Date(data.registration_deadline);
        setIsDeadlinePassed(new Date() > deadline);
      }
    };
    fetchEvent();
  }, []);

  // Set default team leader email and name from logged in user
  useEffect(() => {
    if (!user) return;
    setFormData(prev => ({
      ...prev,
      teamLeader: {
        ...prev.teamLeader,
        email: user.email || prev.teamLeader.email || '',
        fullName: prev.teamLeader.fullName || (user.user_metadata?.full_name as string) || '',
      },
    }));
  }, [user]);

  // Load existing draft
  useEffect(() => {
    if (!user || !eventId) return;

    const loadDraft = async () => {
      setLoading(true);

      const { data: team } = await supabase
        .from('teams')
        .select('*')
        .eq('leader_user_id', user.id)
        .eq('event_id', eventId)
        .single();

      if (team) {
        setTeamId(team.id);
        setRegistrationId(team.registration_id);

        // Load team details
        setFormData(prev => ({
          ...prev,
          teamDetails: {
            teamName: team.team_name || '',
            teamSize: team.team_size || 1,
            participantType: (team.participant_type as ParticipantType) || '',
            participantTypeOther: team.participant_type_other || '',
            startupStage: (team.startup_stage as StartupStage) || '',
            startupDomain: (team.startup_domain as StartupDomain) || '',
            startupDomainOther: team.startup_domain_other || '',
          },
        }));

        // Load team leader
        const { data: leader } = await supabase
          .from('team_members')
          .select('*')
          .eq('team_id', team.id)
          .eq('is_leader', true)
          .single();

        if (leader) {
          setFormData(prev => ({
            ...prev,
            teamLeader: {
              fullName: leader.full_name || (user.user_metadata?.full_name as string) || '',
              email: user.email || leader.email || '',
              phone: leader.phone || '',
              college: leader.college || '',
              isStudent: leader.is_student,
              yearOfStudy: leader.year_of_study || '',
              city: leader.city || '',
              linkedin: leader.linkedin || '',
            },
          }));
        } else {
          setFormData(prev => ({
            ...prev,
            teamLeader: {
              ...prev.teamLeader,
              email: user.email || '',
              fullName: prev.teamLeader.fullName || (user.user_metadata?.full_name as string) || '',
            },
          }));
        }

        // Load team members
        const { data: members } = await supabase
          .from('team_members')
          .select('*')
          .eq('team_id', team.id)
          .eq('is_leader', false)
          .order('member_number');

        if (members) {
          setFormData(prev => ({
            ...prev,
            teamMembers: members.map(m => ({
              fullName: m.full_name || '',
              email: m.email || '',
              phone: m.phone || '',
            })),
          }));
        }

        // Load startup profile
        const { data: profile } = await supabase
          .from('startup_profiles')
          .select('*')
          .eq('team_id', team.id)
          .single();

        if (profile) {
          setFormData(prev => ({
            ...prev,
            startupInfo: {
              problemStatement: profile.problem_statement || '',
              solution: profile.solution || '',
              targetCustomers: profile.target_customers || '',
              uspInnovation: profile.usp_innovation || '',
              currentTraction: profile.current_traction || '',
              businessModel: profile.business_model || '',
              pitchDeckUrl: profile.pitch_deck_url || '',
              websiteUrl: profile.website_url || '',
              linkedinUrl: profile.linkedin_url || '',
              instagramUrl: profile.instagram_url || '',
              demoUrl: profile.demo_url || '',
            },
          }));
        }

        // Load eureka verification
        const { data: eureka } = await supabase
          .from('eureka_verifications')
          .select('*')
          .eq('team_id', team.id)
          .single();

        if (eureka) {
          setFormData(prev => ({
            ...prev,
            eureka: {
              ...prev.eureka,
              registrationStatus: eureka.registration_status as EurekaRegistrationStatus || '',
              eurekaTeamId: eureka.eureka_team_id || '',
              necConfirmed: eureka.nec_confirmed || false,
              proofUrl: eureka.proof_url || eureka.proof_file_path || '',
              proofFile: null,
            },
          }));
        }

        // Load declarations
        const { data: decl } = await supabase
          .from('declarations')
          .select('*')
          .eq('team_id', team.id)
          .single();

        if (decl) {
          setFormData(prev => ({
            ...prev,
            eureka: {
              ...prev.eureka,
              declarations: {
                infoAccurate: decl.info_accurate,
                eurekaRegistrationConfirmed: decl.eureka_registration_confirmed,
                necRequirementUnderstood: decl.nec_requirement_understood,
              },
            },
          }));
        }
      }

      setLoading(false);
    };

    loadDraft();
  }, [user, eventId]);

  // Autosave — debounced 3 seconds
  const triggerAutosave = useCallback(() => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      saveDraft();
    }, 3000);
  }, [teamId, formData, user, eventId]);

  // Update form data with autosave trigger
  const updateFormData = useCallback(
    <K extends keyof RegistrationFormData>(section: K, data: Partial<RegistrationFormData[K]>) => {
      setFormData(prev => ({
        ...prev,
        [section]: { ...prev[section], ...data },
      }));
      triggerAutosave();
    },
    [triggerAutosave]
  );

  const updateTeamMembers = useCallback((members: TeamMemberData[]) => {
    setFormData(prev => ({ ...prev, teamMembers: members }));
    triggerAutosave();
  }, [triggerAutosave]);

  // Save Draft to Supabase
  const saveDraft = async (): Promise<string | null> => {
    if (!user || !eventId) return null;
    setAutosaveStatus('saving');

    try {
      const td = formData.teamDetails;
      const teamData = {
        team_name: td.teamName.trim() || 'Untitled Team',
        team_size: td.teamSize,
        participant_type: (td.participantType || 'student_startup') as ParticipantType,
        participant_type_other: td.participantTypeOther || null,
        startup_stage: (td.startupStage || 'idea') as StartupStage,
        startup_domain: (td.startupDomain || 'other') as StartupDomain,
        startup_domain_other: td.startupDomainOther || null,
        leader_user_id: user.id,
        event_id: eventId,
      };

      let currentTeamId = teamId;

      if (!currentTeamId) {
        // Check if team record already exists in database for this leader & event
        const { data: existingTeam } = await supabase
          .from('teams')
          .select('id')
          .eq('leader_user_id', user.id)
          .eq('event_id', eventId)
          .maybeSingle();

        if (existingTeam) {
          currentTeamId = existingTeam.id;
          setTeamId(existingTeam.id);
        }
      }

      if (currentTeamId) {
        const { error: updateErr } = await supabase.from('teams').update(teamData).eq('id', currentTeamId);
        if (updateErr) throw updateErr;
      } else {
        const { data: newTeam, error: insertErr } = await supabase
          .from('teams')
          .insert(teamData)
          .select()
          .single();

        if (insertErr) throw insertErr;
        if (newTeam) {
          currentTeamId = newTeam.id;
          setTeamId(newTeam.id);
        }
      }

      if (!currentTeamId) throw new Error('Failed to create team record.');

      // Save leader as member 1
      const tl = formData.teamLeader;
      if (tl.fullName || tl.email || user.email) {
        const { error: leaderErr } = await supabase.from('team_members').upsert({
          team_id: currentTeamId,
          member_number: 1,
          full_name: tl.fullName || user.user_metadata?.full_name || 'Leader',
          email: tl.email || user.email || '',
          phone: tl.phone || '',
          college: tl.college || null,
          is_student: tl.isStudent !== false,
          year_of_study: tl.yearOfStudy || null,
          city: tl.city || null,
          linkedin: tl.linkedin || null,
          is_leader: true,
        }, { onConflict: 'team_id,member_number' });

        if (leaderErr) throw leaderErr;
      }

      // Save team members
      for (let i = 0; i < td.teamSize - 1; i++) {
        const member = formData.teamMembers[i];
        if (member && (member.fullName || member.email)) {
          const { error: memberErr } = await supabase.from('team_members').upsert({
            team_id: currentTeamId,
            member_number: i + 2,
            full_name: member.fullName || '',
            email: member.email || '',
            phone: member.phone || '',
            is_leader: false,
          }, { onConflict: 'team_id,member_number' });

          if (memberErr) throw memberErr;
        }
      }

      // Remove extra members if team size decreased
      if (td.teamSize < 3) {
        await supabase.from('team_members')
          .delete()
          .eq('team_id', currentTeamId)
          .gt('member_number', td.teamSize);
      }

      // Save startup profile
      const si = formData.startupInfo;
      const { error: startupErr } = await supabase.from('startup_profiles').upsert({
        team_id: currentTeamId,
        problem_statement: si.problemStatement || null,
        solution: si.solution || null,
        target_customers: si.targetCustomers || null,
        usp_innovation: si.uspInnovation || null,
        current_traction: si.currentTraction || null,
        business_model: si.businessModel || null,
        pitch_deck_url: si.pitchDeckUrl || null,
        website_url: si.websiteUrl || null,
        linkedin_url: si.linkedinUrl || null,
        instagram_url: si.instagramUrl || null,
        demo_url: si.demoUrl || null,
      }, { onConflict: 'team_id' });

      if (startupErr) throw startupErr;

      // Save eureka verification
      const ek = formData.eureka;
      if (ek.registrationStatus) {
        const { error: eurekaErr } = await supabase.from('eureka_verifications').upsert({
          team_id: currentTeamId,
          registration_status: ek.registrationStatus,
          eureka_team_id: ek.eurekaTeamId || null,
          nec_confirmed: ek.necConfirmed,
          proof_url: ek.proofUrl || null,
          required_nec_id: 'NEC2685106',
        }, { onConflict: 'team_id' });

        if (eurekaErr) throw eurekaErr;
      }

      // Save declarations
      const { error: declErr } = await supabase.from('declarations').upsert({
        team_id: currentTeamId,
        info_accurate: ek.declarations.infoAccurate,
        eureka_registration_confirmed: ek.declarations.eurekaRegistrationConfirmed,
        nec_requirement_understood: ek.declarations.necRequirementUnderstood,
      }, { onConflict: 'team_id' });

      if (declErr) throw declErr;

      setAutosaveStatus('saved');
      setLastSaved(new Date());
      return currentTeamId;
    } catch (err: any) {
      console.error('Autosave error:', err);
      setAutosaveStatus('error');
      return null;
    }
  };

  // Validate current step
  const validateCurrentStep = (): boolean => {
    let stepErrors: StepErrors = {};

    switch (currentStep) {
      case 1:
        stepErrors = validateStep1(formData.teamDetails);
        break;
      case 2:
        stepErrors = validateStep2(formData.teamLeader);
        break;
      case 3:
        stepErrors = validateStep3(formData.teamMembers, formData.teamDetails.teamSize, formData.teamLeader.email);
        break;
      case 4:
        stepErrors = validateStep4(formData.startupInfo);
        break;
      case 5:
        stepErrors = validateStep5(formData.eureka);
        break;
    }

    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  // Navigate steps
  const goToStep = (step: number) => {
    setErrors({});
    setCurrentStep(step);
  };

  const nextStep = () => {
    if (validateCurrentStep()) {
      setCompletedSteps(prev => [...new Set([...prev, currentStep])]);
      setCurrentStep(prev => Math.min(prev + 1, 5));
      saveDraft();
    }
  };

  const prevStep = () => {
    setErrors({});
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  // Submit application
  const submitApplication = async (): Promise<{ success: boolean; registrationId?: string; error?: string }> => {
    if (isDeadlinePassed) {
      return { success: false, error: 'Registration deadline has passed.' };
    }

    // Validate all steps
    const allErrors = {
      ...validateStep1(formData.teamDetails),
      ...validateStep2(formData.teamLeader),
      ...validateStep3(formData.teamMembers, formData.teamDetails.teamSize, formData.teamLeader.email),
      ...validateStep4(formData.startupInfo),
      ...validateStep5(formData.eureka),
    };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      return { success: false, error: 'Please fix all validation errors before submitting.' };
    }

    setLoading(true);

    try {
      // Save everything first and get active team id
      const activeTeamId = await saveDraft();
      const finalTeamId = activeTeamId || teamId;

      if (!finalTeamId) {
        throw new Error('Could not persist team details to database.');
      }

      // Check if team already has a registration_id
      const { data: teamRow } = await supabase
        .from('teams')
        .select('registration_id')
        .eq('id', finalTeamId)
        .single();

      let newRegId = teamRow?.registration_id;

      if (!newRegId) {
        try {
          const { data: regIdData, error: rpcErr } = await supabase.rpc('generate_registration_id');
          if (!rpcErr && regIdData) {
            newRegId = regIdData;
          } else {
            newRegId = `RISE-EUR-${String(Date.now()).slice(-6)}`;
          }
        } catch (rpcEx) {
          console.warn('RPC registration ID fallback:', rpcEx);
          newRegId = `RISE-EUR-${String(Date.now()).slice(-6)}`;
        }
      }

      // Update team status (DB trigger ensures unique registration_id if null)
      const updatePayload: { application_status: ApplicationStatus; submitted_at: string; registration_id?: string } = {
        application_status: 'submitted',
        submitted_at: new Date().toISOString(),
      };

      if (newRegId) {
        updatePayload.registration_id = newRegId;
      }

      const { data: updatedTeam, error } = await supabase
        .from('teams')
        .update(updatePayload)
        .eq('id', finalTeamId)
        .select('registration_id')
        .single();

      if (error) throw error;

      const finalRegId = updatedTeam?.registration_id || newRegId || 'RISE-EUR-SUBMITTED';
      setRegistrationId(finalRegId);
      setLoading(false);
      return { success: true, registrationId: finalRegId };
    } catch (err: any) {
      setLoading(false);
      console.error('Submission error:', err);
      return { success: false, error: err?.message || 'Failed to submit application. Please try again.' };
    }
  };

  return {
    formData,
    updateFormData,
    updateTeamMembers,
    currentStep,
    completedSteps,
    errors,
    setErrors,
    loading,
    autosaveStatus,
    lastSaved,
    teamId,
    registrationId,
    isDeadlinePassed,
    goToStep,
    nextStep,
    prevStep,
    saveDraft,
    submitApplication,
    validateCurrentStep,
  };
}
