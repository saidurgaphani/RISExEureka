import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { logger } from '../lib/logger';
import { EVENT_CONFIG, isRegistrationClosed } from '../config/event.config';
import { isValidEmail, isValidPhone, validateTeamMembers } from '../lib/validation';
import type {
  ParticipantType, StartupStage, StartupDomain,
  EurekaRegistrationStatus,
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

export function validateStep1(data: TeamDetailsData): StepErrors {
  const errors: StepErrors = {};
  if (!data.teamName.trim()) errors.teamName = 'Team name is required';
  if (data.teamName.trim().length > 100) errors.teamName = 'Team name is too long (max 100 chars)';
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
  else if (!isValidEmail(data.email)) errors.email = 'Invalid email format';
  if (!data.phone.trim()) errors.phone = 'Phone number is required';
  else if (!isValidPhone(data.phone)) errors.phone = 'Invalid phone number';
  if (!data.college.trim()) errors.college = 'College/Organization is required';
  if (data.isStudent === null) errors.isStudent = 'Please select your student status';
  if (data.isStudent && !data.yearOfStudy) errors.yearOfStudy = 'Select your year of study';
  if (!data.city.trim()) errors.city = 'City is required';
  return errors;
}

export function validateStep3(members: TeamMemberData[], teamSize: number, leaderEmail: string): StepErrors {
  return validateTeamMembers(members, teamSize, leaderEmail);
}

export function validateStep4(data: StartupInfoData): StepErrors {
  const errors: StepErrors = {};
  if (!data.problemStatement.trim()) errors.problemStatement = 'Problem statement is required';
  if (!data.solution.trim()) errors.solution = 'Proposed solution is required';
  if (!data.targetCustomers.trim()) errors.targetCustomers = 'Target customer segment is required';
  if (!data.uspInnovation.trim()) errors.uspInnovation = 'USP / Key differentiator is required';
  if (!data.businessModel.trim()) errors.businessModel = 'Business model & monetization is required';
  return errors;
}

export function validateStep5(data: EurekaData): StepErrors {
  const errors: StepErrors = {};
  if (!data.registrationStatus) {
    errors.registrationStatus = 'Please indicate your Eureka! registration status';
  } else if (data.registrationStatus === 'registered') {
    if (!data.eurekaTeamId || !data.eurekaTeamId.trim()) {
      errors.eurekaTeamId = 'Eureka! Registration ID is mandatory. Please enter your Team ID.';
    }
  } else if (data.registrationStatus === 'will_register') {
    errors.registrationStatus = 'You must complete registration on the official Eureka! portal before submitting.';
  }

  if (!data.declarations.infoAccurate) {
    errors.infoAccurate = 'You must declare that all provided information is accurate';
  }
  if (!data.declarations.eurekaRegistrationConfirmed) {
    errors.eurekaRegistrationConfirmed = 'You must confirm official Eureka! registration';
  }
  if (!data.declarations.necRequirementUnderstood) {
    errors.necRequirementUnderstood = 'You must confirm usage of referral code NEC2685106';
  }

  return errors;
}

/* -------------------------------------------------------------------------
   Main Hook
   ------------------------------------------------------------------------- */
export function useRegistration() {
  const { user, appUser } = useAuth();
  const [formData, setFormData] = useState<RegistrationFormData>(initialFormData);
  const formDataRef = useRef<RegistrationFormData>(initialFormData);
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<StepErrors>({});
  const [loading, setLoading] = useState(true);
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);
  const [isDeadlinePassed, setIsDeadlinePassed] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string>('draft');
  const [effectiveUserId, setEffectiveUserId] = useState<string | null>(appUser?.id || null);

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Synchronize user ID resolution
  useEffect(() => {
    if (appUser?.id) {
      setEffectiveUserId(appUser.id);
    }
  }, [appUser?.id]);

  // Unified Registration Initialization: user, event, and team draft
  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // 1. Resolve User ID
        let resolvedUserId = effectiveUserId;
        if (!resolvedUserId && user.email) {
          const cleanEmail = user.email.trim().toLowerCase();
          const { data: userData } = await supabase
            .from('users')
            .select('id')
            .eq('email', cleanEmail)
            .maybeSingle();

          if (userData?.id) {
            resolvedUserId = userData.id;
            if (isMounted) setEffectiveUserId(userData.id);
          }
        }

        // 2. Fetch Active Event
        const { data: eventData } = await supabase
          .from('events')
          .select('*')
          .eq('is_active', true)
          .limit(1)
          .maybeSingle();

        let resolvedEventId = eventData?.id || null;
        if (isMounted) {
          setEventId(resolvedEventId);
          const deadlinePassed = eventData?.registration_deadline
            ? new Date().getTime() > new Date(eventData.registration_deadline).getTime()
            : isRegistrationClosed();
          setIsDeadlinePassed(deadlinePassed);
        }

        if (!resolvedUserId) {
          if (isMounted) setLoading(false);
          return;
        }

        // 3. Load Draft / Submitted Registration
        const { data: teamData } = await supabase
          .from('teams')
          .select('*')
          .eq('leader_user_id', resolvedUserId)
          .maybeSingle();

        if (teamData && isMounted) {
          setTeamId(teamData.id);
          setRegistrationId(teamData.registration_id || null);
          setApplicationStatus(teamData.application_status);

          if (teamData.application_status !== 'draft') {
            setIsSubmitted(true);
          }

          // Fetch associated details
          const [
            { data: membersData },
            { data: profileData },
            { data: eurekaData },
            { data: declarationData },
          ] = await Promise.all([
            supabase.from('team_members').select('*').eq('team_id', teamData.id).order('member_number'),
            supabase.from('startup_profiles').select('*').eq('team_id', teamData.id).maybeSingle(),
            supabase.from('eureka_verifications').select('*').eq('team_id', teamData.id).maybeSingle(),
            supabase.from('declarations').select('*').eq('team_id', teamData.id).maybeSingle(),
          ]);

          const leaderMember = membersData?.find(m => m.is_leader) || membersData?.[0];
          const otherMembers = (membersData || []).filter(m => !m.is_leader);

          const loadedData: RegistrationFormData = {
            teamDetails: {
              teamName: teamData.team_name || '',
              teamSize: teamData.team_size || 1,
              participantType: (teamData.participant_type as ParticipantType) || '',
              participantTypeOther: teamData.participant_type_other || '',
              startupStage: (teamData.startup_stage as StartupStage) || '',
              startupDomain: (teamData.startup_domain as StartupDomain) || '',
              startupDomainOther: teamData.startup_domain_other || '',
            },
            teamLeader: {
              fullName: leaderMember?.full_name || user.displayName || '',
              email: leaderMember?.email || user.email || '',
              phone: leaderMember?.phone || '',
              college: leaderMember?.college || '',
              isStudent: leaderMember?.is_student ?? null,
              yearOfStudy: leaderMember?.year_of_study || '',
              city: leaderMember?.city || '',
              linkedin: leaderMember?.linkedin || '',
            },
            teamMembers: otherMembers.map(m => ({
              fullName: m.full_name || '',
              email: m.email || '',
              phone: m.phone || '',
            })),
            startupInfo: {
              problemStatement: profileData?.problem_statement || '',
              solution: profileData?.solution || '',
              targetCustomers: profileData?.target_customers || '',
              uspInnovation: profileData?.usp_innovation || '',
              currentTraction: profileData?.current_traction || '',
              businessModel: profileData?.business_model || '',
              pitchDeckUrl: profileData?.pitch_deck_url || '',
              websiteUrl: profileData?.website_url || '',
              linkedinUrl: profileData?.linkedin_url || '',
              instagramUrl: profileData?.instagram_url || '',
              demoUrl: profileData?.demo_url || '',
            },
            eureka: {
              registrationStatus: (eurekaData?.registration_status as EurekaRegistrationStatus) || '',
              eurekaTeamId: eurekaData?.eureka_team_id || '',
              necConfirmed: eurekaData?.nec_confirmed || false,
              proofFile: null,
              proofUrl: eurekaData?.proof_url || '',
              declarations: {
                infoAccurate: declarationData?.info_accurate || false,
                eurekaRegistrationConfirmed: declarationData?.eureka_registration_confirmed || false,
                necRequirementUnderstood: declarationData?.nec_requirement_understood || false,
              },
            },
          };

          setFormData(loadedData);
          formDataRef.current = loadedData;
        } else if (isMounted) {
          // Pre-populate leader info from auth
          const seededData: RegistrationFormData = {
            ...initialFormData,
            teamLeader: {
              ...initialFormData.teamLeader,
              fullName: user.displayName || appUser?.full_name || '',
              email: user.email || '',
            },
          };
          setFormData(seededData);
          formDataRef.current = seededData;
        }
      } catch (err) {
        logger.error('Registration initialization error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    initialize();

    return () => {
      isMounted = false;
    };
  }, [user, effectiveUserId]);

  // Save Draft to Supabase
  const saveDraft = useCallback(async (customData?: RegistrationFormData): Promise<string | null> => {
    if (isSubmitted) return teamId;
    const currentData = customData || formDataRef.current;
    let uid = effectiveUserId;
    if (!uid && user?.email) {
      const cleanEmail = user.email.trim().toLowerCase();
      const { data } = await supabase.from('users').select('id').eq('email', cleanEmail).maybeSingle();
      if (data?.id) {
        uid = data.id;
        setEffectiveUserId(data.id);
      }
    }
    if (!uid) return null;

    setAutosaveStatus('saving');

    try {
      const td = currentData.teamDetails;
      const teamData = {
        team_name: td.teamName.trim() || 'Untitled Team',
        team_size: td.teamSize,
        participant_type: (td.participantType || 'student_startup') as ParticipantType,
        participant_type_other: td.participantTypeOther || null,
        startup_stage: (td.startupStage || 'idea') as StartupStage,
        startup_domain: (td.startupDomain || 'other') as StartupDomain,
        startup_domain_other: td.startupDomainOther || null,
        leader_user_id: uid,
        event_id: eventId || '00000000-0000-0000-0000-000000000000',
      };

      let currentTeamId = teamId;

      if (!currentTeamId) {
        const { data: existingTeam } = await supabase
          .from('teams')
          .select('id')
          .eq('leader_user_id', uid)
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

      // Save leader
      const tl = currentData.teamLeader;
      if (tl.fullName || tl.email || user?.email) {
        await supabase.from('team_members').upsert({
          team_id: currentTeamId,
          member_number: 1,
          full_name: tl.fullName || user?.displayName || appUser?.full_name || 'Leader',
          email: tl.email || user?.email || '',
          phone: tl.phone || '',
          college: tl.college || null,
          is_student: tl.isStudent !== false,
          year_of_study: tl.yearOfStudy || null,
          city: tl.city || null,
          linkedin: tl.linkedin || null,
          is_leader: true,
        }, { onConflict: 'team_id,member_number' });
      }

      // Save additional members
      for (let i = 0; i < td.teamSize - 1; i++) {
        const member = currentData.teamMembers[i];
        if (member && (member.fullName || member.email)) {
          await supabase.from('team_members').upsert({
            team_id: currentTeamId,
            member_number: i + 2,
            full_name: member.fullName || '',
            email: member.email || '',
            phone: member.phone || '',
            is_leader: false,
          }, { onConflict: 'team_id,member_number' });
        }
      }

      // Prune members if size decreased
      if (td.teamSize < 3) {
        await supabase.from('team_members')
          .delete()
          .eq('team_id', currentTeamId)
          .gt('member_number', td.teamSize);
      }

      // Save startup profile
      const si = currentData.startupInfo;
      await supabase.from('startup_profiles').upsert({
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

      // Save Eureka verification
      const ek = currentData.eureka;
      if (ek.registrationStatus) {
        await supabase.from('eureka_verifications').upsert({
          team_id: currentTeamId,
          registration_status: ek.registrationStatus,
          eureka_team_id: ek.eurekaTeamId || null,
          nec_confirmed: ek.necConfirmed,
          proof_url: ek.proofUrl || null,
          required_nec_id: EVENT_CONFIG.REQUIRED_NEC_ID,
        }, { onConflict: 'team_id' });
      }

      // Save declarations
      await supabase.from('declarations').upsert({
        team_id: currentTeamId,
        info_accurate: ek.declarations.infoAccurate,
        eureka_registration_confirmed: ek.declarations.eurekaRegistrationConfirmed,
        nec_requirement_understood: ek.declarations.necRequirementUnderstood,
      }, { onConflict: 'team_id' });

      setAutosaveStatus('saved');
      setLastSaved(new Date());
      return currentTeamId;
    } catch (err) {
      logger.error('Save draft error:', err);
      setAutosaveStatus('error');
      return null;
    }
  }, [isSubmitted, teamId, effectiveUserId, user, eventId, appUser?.full_name]);

  // Update field data with auto-save scheduling
  const updateFormData = useCallback(
    <K extends keyof RegistrationFormData>(
      section: K,
      data: Partial<RegistrationFormData[K]>
    ) => {
      setFormData(prev => {
        const updated = {
          ...prev,
          [section]: {
            ...prev[section],
            ...data,
          },
        };
        formDataRef.current = updated;
        return updated;
      });

      // Clear adjacent field errors
      setErrors(prevErrors => {
        if (!prevErrors || Object.keys(prevErrors).length === 0) return prevErrors;
        const newErrors = { ...prevErrors };
        Object.keys(data).forEach(field => {
          if (newErrors[field]) delete newErrors[field];
        });
        return newErrors;
      });

      setAutosaveStatus('idle');

      // Debounce autosave draft (1500ms)
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(() => {
        saveDraft(formDataRef.current);
      }, 1500);
    },
    [saveDraft]
  );

  const updateTeamMembers = useCallback((members: TeamMemberData[]) => {
    setFormData(prev => {
      const updated = { ...prev, teamMembers: members };
      formDataRef.current = updated;
      return updated;
    });

    setErrors(prevErrors => {
      if (!prevErrors || Object.keys(prevErrors).length === 0) return prevErrors;
      const newErrors = { ...prevErrors };
      members.forEach((m, idx) => {
        const prefix = `member${idx + 2}`;
        if (m.fullName && m.fullName.trim().length > 0) delete newErrors[`${prefix}_fullName`];
        if (m.email && m.email.trim().length > 0) delete newErrors[`${prefix}_email`];
        if (m.phone && m.phone.trim().length > 0) delete newErrors[`${prefix}_phone`];
      });
      return newErrors;
    });

    setAutosaveStatus('idle');

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      saveDraft(formDataRef.current);
    }, 1500);
  }, [saveDraft]);



  // Validate current step
  const validateCurrentStep = (): boolean => {
    let stepErrors: StepErrors = {};
    const currentData = formDataRef.current;

    switch (currentStep) {
      case 1:
        stepErrors = validateStep1(currentData.teamDetails);
        break;
      case 2:
        stepErrors = validateStep2(currentData.teamLeader);
        break;
      case 3:
        stepErrors = validateStep3(currentData.teamMembers, currentData.teamDetails.teamSize, currentData.teamLeader.email);
        break;
      case 4:
        stepErrors = validateStep4(currentData.startupInfo);
        break;
      case 5:
        stepErrors = validateStep5(currentData.eureka);
        break;
    }

    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const goToStep = (step: number) => {
    setErrors({});
    setCurrentStep(step);
  };

  const nextStep = async () => {
    if (validateCurrentStep()) {
      setCompletedSteps(prev => [...new Set([...prev, currentStep])]);
      await saveDraft(formDataRef.current);
      setCurrentStep(prev => Math.min(prev + 1, 5));
    }
  };

  const prevStep = () => {
    setErrors({});
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  // Submit application using transactional atomic RPC
  const submitApplication = async (): Promise<{ success: boolean; registrationId?: string; error?: string }> => {
    if (isRegistrationClosed()) {
      return { success: false, error: 'Registration deadline has passed.' };
    }

    const allErrors = {
      ...validateStep1(formData.teamDetails),
      ...validateStep2(formData.teamLeader),
      ...validateStep3(formData.teamMembers, formData.teamDetails.teamSize, formData.teamLeader.email),
      ...validateStep4(formData.startupInfo),
      ...validateStep5(formData.eureka),
    };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      return { success: false, error: 'Please resolve all required validation items before submitting.' };
    }

    setLoading(true);

    try {
      const activeTeamId = await saveDraft();
      const finalTeamId = activeTeamId || teamId;

      if (!finalTeamId) {
        throw new Error('Could not initialize team record for submission.');
      }

      // Execute Atomic Database RPC (Zero-Fallback in production)
      const { data: rpcResult, error: rpcError } = await supabase.rpc('submit_team_registration', {
        p_team_id: finalTeamId,
        p_event_id: eventId,
      });

      if (rpcError) {
        throw new Error(rpcError.message || 'Submission rejected by server validation.');
      }

      const resObj = rpcResult as { success?: boolean; error?: string; registration_id?: string };
      if (resObj && resObj.success === false) {
        throw new Error(resObj.error || 'Server validation rejected the application submission.');
      }

      const finalRegId = resObj?.registration_id || 'RISE-EUR-SUBMITTED';

      setRegistrationId(finalRegId);
      setIsSubmitted(true);
      setApplicationStatus('submitted');
      setLoading(false);
      logger.track('registration_submitted', { teamId: finalTeamId, registrationId: finalRegId });
      return { success: true, registrationId: finalRegId };
    } catch (err: unknown) {
      setLoading(false);
      logger.error('Submission error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to submit application. Please try again.';
      return { success: false, error: msg };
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
    isSubmitted,
    applicationStatus,
    goToStep,
    nextStep,
    prevStep,
    saveDraft,
    submitApplication,
    validateCurrentStep,
  };
}
