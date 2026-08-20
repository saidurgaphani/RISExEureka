import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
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
  const { user, appUser } = useAuth();
  const [formData, setFormData] = useState<RegistrationFormData>(initialFormData);
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<StepErrors>({});
  const [loading, setLoading] = useState(Boolean(user));
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>('idle');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [isDeadlinePassed, setIsDeadlinePassed] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string>('draft');

  const [effectiveUserId, setEffectiveUserId] = useState<string | null>(appUser?.id || null);

  // Unified Registration Initialization: user, event, and team draft
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const initialize = async () => {
      setLoading(true);

      try {
        // 1. Resolve effective user ID
        let uid = appUser?.id;
        if (!uid && user.email) {
          const cleanEmail = user.email.trim().toLowerCase();
          const { data: existingUser } = await supabase
            .from('users')
            .select('id, full_name')
            .eq('email', cleanEmail)
            .maybeSingle();

          if (existingUser?.id) {
            uid = existingUser.id;
          } else {
            const { data: newUser } = await supabase
              .from('users')
              .insert({
                email: cleanEmail,
                full_name: user.displayName || 'Participant',
                role: 'participant',
              })
              .select('id')
              .single();
            if (newUser?.id) uid = newUser.id;
          }
        }

        if (!uid || !isMounted) {
          if (isMounted) setLoading(false);
          return;
        }

        setEffectiveUserId(uid);

        // Pre-fill leader basic details from logged-in account
        setFormData(prev => ({
          ...prev,
          teamLeader: {
            ...prev.teamLeader,
            email: user.email || prev.teamLeader.email || '',
            fullName: prev.teamLeader.fullName || user.displayName || appUser?.full_name || '',
          },
        }));

        // 2. Fetch active event
        const { data: eventData } = await supabase
          .from('events')
          .select('*')
          .eq('is_active', true)
          .maybeSingle();

        if (eventData && isMounted) {
          setEventId(eventData.id);
          const deadline = new Date(eventData.registration_deadline);
          setIsDeadlinePassed(new Date() > deadline);
        }

        // 3. Fetch user's team
        const { data: team } = await supabase
          .from('teams')
          .select('*')
          .eq('leader_user_id', uid)
          .maybeSingle();

        if (team && isMounted) {
          setTeamId(team.id);
          setRegistrationId(team.registration_id);
          setApplicationStatus(team.application_status);
          if (team.application_status !== 'draft') {
            setIsSubmitted(true);
          }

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
            .maybeSingle();

          if (leader && isMounted) {
            setFormData(prev => ({
              ...prev,
              teamLeader: {
                fullName: leader.full_name || user?.displayName || appUser?.full_name || '',
                email: user?.email || leader.email || '',
                phone: leader.phone || '',
                college: leader.college || '',
                isStudent: leader.is_student,
                yearOfStudy: leader.year_of_study || '',
                city: leader.city || '',
                linkedin: leader.linkedin || '',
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

          if (members && isMounted) {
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
            .maybeSingle();

          if (profile && isMounted) {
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
            .maybeSingle();

          if (eureka && isMounted) {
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
            .maybeSingle();

          if (decl && isMounted) {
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
      } catch (err) {
        console.error('Error loading registration:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initialize();

    return () => {
      isMounted = false;
    };
  }, [user, appUser]);

  const formDataRef = useRef<RegistrationFormData>(formData);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  // Update form data and clear active field errors on input
  const updateFormData = useCallback(
    <K extends keyof RegistrationFormData>(section: K, data: Partial<RegistrationFormData[K]>) => {
      setFormData(prev => {
        const updated = {
          ...prev,
          [section]: { ...prev[section], ...data },
        };
        formDataRef.current = updated;
        return updated;
      });

      // Clear errors for fields that have been updated
      setErrors(prevErrors => {
        if (!prevErrors || Object.keys(prevErrors).length === 0) return prevErrors;
        const newErrors = { ...prevErrors };

        Object.keys(data).forEach(key => {
          delete newErrors[key];

          // Handle declarations object in eureka step
          if (key === 'declarations' && typeof (data as any).declarations === 'object') {
            const decls = (data as any).declarations;
            Object.keys(decls).forEach(declKey => {
              if (decls[declKey] === true) {
                delete newErrors[declKey];
              }
            });
          }
        });

        // Handle specific conditional field clears
        if ((data as any).participantType && (data as any).participantType !== 'other') {
          delete newErrors.participantTypeOther;
        }
        if ((data as any).startupDomain && (data as any).startupDomain !== 'other') {
          delete newErrors.startupDomainOther;
        }
        if ((data as any).isStudent === false) {
          delete newErrors.yearOfStudy;
        }

        return newErrors;
      });

      setAutosaveStatus('idle');
    },
    []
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
  }, []);

  // Save Step Data / Full Draft to Supabase
  const saveDraft = async (customData?: RegistrationFormData): Promise<string | null> => {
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
    if (!uid || !eventId) return null;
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
        event_id: eventId,
      };

      let currentTeamId = teamId;

      if (!currentTeamId) {
        // Check if team record already exists in database for this leader & event
        const { data: existingTeam } = await supabase
          .from('teams')
          .select('id')
          .eq('leader_user_id', uid)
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
      const tl = currentData.teamLeader;
      if (tl.fullName || tl.email || user?.email) {
        const { error: leaderErr } = await supabase.from('team_members').upsert({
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

        if (leaderErr) throw leaderErr;
      }

      // Save team members
      for (let i = 0; i < td.teamSize - 1; i++) {
        const member = currentData.teamMembers[i];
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
      const si = currentData.startupInfo;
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
      const ek = currentData.eureka;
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
      console.error('Save draft error:', err);
      setAutosaveStatus('error');
      return null;
    }
  };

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

  // Navigate steps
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

      // Update team status to submitted — the PostgreSQL trigger trg_assign_team_registration_id automatically computes and assigns a unique registration_id
      const { data: updatedTeam, error } = await supabase
        .from('teams')
        .update({
          application_status: 'submitted',
          submitted_at: new Date().toISOString(),
        })
        .eq('id', finalTeamId)
        .select('registration_id')
        .single();

      if (error) throw error;

      const finalRegId = updatedTeam?.registration_id || 'RISE-EUR-SUBMITTED';
      setRegistrationId(finalRegId);
      setIsSubmitted(true);
      setApplicationStatus('submitted');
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
