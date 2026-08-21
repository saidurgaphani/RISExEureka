export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      admin_notes: {
        Row: {
          created_at: string
          created_by: string
          id: string
          note: string
          team_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          note: string
          team_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          note?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_notes_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          event_id: string
          id: string
          is_published: boolean
          published_at: string | null
          title: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          event_id: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          event_id?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      declarations: {
        Row: {
          created_at: string
          declared_at: string | null
          eureka_registration_confirmed: boolean
          id: string
          info_accurate: boolean
          nec_requirement_understood: boolean
          team_id: string
        }
        Insert: {
          created_at?: string
          declared_at?: string | null
          eureka_registration_confirmed?: boolean
          id?: string
          info_accurate?: boolean
          nec_requirement_understood?: boolean
          team_id: string
        }
        Update: {
          created_at?: string
          declared_at?: string | null
          eureka_registration_confirmed?: boolean
          id?: string
          info_accurate?: boolean
          nec_requirement_understood?: boolean
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "declarations_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      eureka_verifications: {
        Row: {
          created_at: string
          eureka_team_id: string | null
          id: string
          nec_confirmed: boolean | null
          proof_file_path: string | null
          proof_url: string | null
          registration_status: string
          required_nec_id: string
          team_id: string
          updated_at: string
          verification_notes: string | null
          verification_status: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string
          eureka_team_id?: string | null
          id?: string
          nec_confirmed?: boolean | null
          proof_file_path?: string | null
          proof_url?: string | null
          registration_status?: string
          required_nec_id?: string
          team_id: string
          updated_at?: string
          verification_notes?: string | null
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          eureka_team_id?: string | null
          id?: string
          nec_confirmed?: boolean | null
          proof_file_path?: string | null
          proof_url?: string | null
          registration_status?: string
          required_nec_id?: string
          team_id?: string
          updated_at?: string
          verification_notes?: string | null
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eureka_verifications_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eureka_verifications_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          is_active: boolean
          max_team_size: number
          min_shortlist_target: number | null
          name: string
          pitch_date: string | null
          pitch_duration_minutes: number
          qa_duration_minutes: number
          registration_deadline: string
          registration_start: string | null
          required_nec_id: string
          results_published: boolean
          updated_at: string
          venue: string | null
          timeline?: Array<{ id: string; date: string; title: string; description: string; isActive?: boolean }> | null
        }
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          max_team_size?: number
          min_shortlist_target?: number | null
          name?: string
          pitch_date?: string | null
          pitch_duration_minutes?: number
          qa_duration_minutes?: number
          registration_deadline?: string
          registration_start?: string | null
          required_nec_id?: string
          results_published?: boolean
          updated_at?: string
          venue?: string | null
          timeline?: Array<{ id: string; date: string; title: string; description: string; isActive?: boolean }> | null
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          max_team_size?: number
          min_shortlist_target?: number | null
          name?: string
          pitch_date?: string | null
          pitch_duration_minutes?: number
          qa_duration_minutes?: number
          registration_deadline?: string
          registration_start?: string | null
          required_nec_id?: string
          results_published?: boolean
          updated_at?: string
          venue?: string | null
          timeline?: Array<{ id: string; date: string; title: string; description: string; isActive?: boolean }> | null
        }
        Relationships: []
      }
      feedback: {
        Row: {
          areas_for_improvement: string | null
          created_at: string
          general_feedback: string | null
          id: string
          judge_id: string
          strengths: string | null
          team_id: string
          updated_at: string
        }
        Insert: {
          areas_for_improvement?: string | null
          created_at?: string
          general_feedback?: string | null
          id?: string
          judge_id: string
          strengths?: string | null
          team_id: string
          updated_at?: string
        }
        Update: {
          areas_for_improvement?: string | null
          created_at?: string
          general_feedback?: string | null
          id?: string
          judge_id?: string
          strengths?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "judges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      judge_assignments: {
        Row: {
          assigned_at: string
          id: string
          judge_id: string
          team_id: string
        }
        Insert: {
          assigned_at?: string
          id?: string
          judge_id: string
          team_id: string
        }
        Update: {
          assigned_at?: string
          id?: string
          judge_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "judge_assignments_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "judges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "judge_assignments_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      judges: {
        Row: {
          access_code: string | null
          bio: string | null
          created_at: string
          designation: string | null
          email: string
          event_id: string
          id: string
          is_active: boolean
          linkedin: string | null
          name: string
          organization: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          access_code?: string | null
          bio?: string | null
          created_at?: string
          designation?: string | null
          email: string
          event_id: string
          id?: string
          is_active?: boolean
          linkedin?: string | null
          name: string
          organization?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          access_code?: string | null
          bio?: string | null
          created_at?: string
          designation?: string | null
          email?: string
          event_id?: string
          id?: string
          is_active?: boolean
          linkedin?: string | null
          name?: string
          organization?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "judges_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "judges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pitch_slots: {
        Row: {
          created_at: string
          end_time: string | null
          event_id: string
          id: string
          slot_number: number | null
          start_time: string | null
          status: string
          team_id: string | null
          updated_at: string
          venue: string | null
        }
        Insert: {
          created_at?: string
          end_time?: string | null
          event_id: string
          id?: string
          slot_number?: number | null
          start_time?: string | null
          status?: string
          team_id?: string | null
          updated_at?: string
          venue?: string | null
        }
        Update: {
          created_at?: string
          end_time?: string | null
          event_id?: string
          id?: string
          slot_number?: number | null
          start_time?: string | null
          status?: string
          team_id?: string | null
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pitch_slots_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pitch_slots_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      scores: {
        Row: {
          business_model: number | null
          created_at: string
          feasibility: number | null
          id: string
          innovation_usp: number | null
          judge_id: string
          market_potential: number | null
          pitch_quality: number | null
          problem_need: number | null
          qa_score: number | null
          solution: number | null
          submitted_at: string | null
          team_id: string
          total_score: number | null
          updated_at: string
        }
        Insert: {
          business_model?: number | null
          created_at?: string
          feasibility?: number | null
          id?: string
          innovation_usp?: number | null
          judge_id: string
          market_potential?: number | null
          pitch_quality?: number | null
          problem_need?: number | null
          qa_score?: number | null
          solution?: number | null
          submitted_at?: string | null
          team_id: string
          total_score?: number | null
          updated_at?: string
        }
        Update: {
          business_model?: number | null
          created_at?: string
          feasibility?: number | null
          id?: string
          innovation_usp?: number | null
          judge_id?: string
          market_potential?: number | null
          pitch_quality?: number | null
          problem_need?: number | null
          qa_score?: number | null
          solution?: number | null
          submitted_at?: string | null
          team_id?: string
          total_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scores_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "judges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      startup_profiles: {
        Row: {
          business_model: string | null
          created_at: string
          current_traction: string | null
          demo_url: string | null
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          pitch_deck_file_path: string | null
          pitch_deck_url: string | null
          problem_statement: string | null
          solution: string | null
          target_customers: string | null
          team_id: string
          updated_at: string
          usp_innovation: string | null
          website_url: string | null
        }
        Insert: {
          business_model?: string | null
          created_at?: string
          current_traction?: string | null
          demo_url?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          pitch_deck_file_path?: string | null
          pitch_deck_url?: string | null
          problem_statement?: string | null
          solution?: string | null
          target_customers?: string | null
          team_id: string
          updated_at?: string
          usp_innovation?: string | null
          website_url?: string | null
        }
        Update: {
          business_model?: string | null
          created_at?: string
          current_traction?: string | null
          demo_url?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          pitch_deck_file_path?: string | null
          pitch_deck_url?: string | null
          problem_statement?: string | null
          solution?: string | null
          target_customers?: string | null
          team_id?: string
          updated_at?: string
          usp_innovation?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "startup_profiles_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          old_status: string | null
          reason: string | null
          team_id: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          old_status?: string | null
          reason?: string | null
          team_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          old_status?: string | null
          reason?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "status_history_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          city: string | null
          college: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          is_leader: boolean
          is_student: boolean | null
          linkedin: string | null
          member_number: number
          phone: string
          team_id: string
          updated_at: string
          year_of_study: string | null
        }
        Insert: {
          city?: string | null
          college?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          is_leader?: boolean
          is_student?: boolean | null
          linkedin?: string | null
          member_number: number
          phone: string
          team_id: string
          updated_at?: string
          year_of_study?: string | null
        }
        Update: {
          city?: string | null
          college?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_leader?: boolean
          is_student?: boolean | null
          linkedin?: string | null
          member_number?: number
          phone?: string
          team_id?: string
          updated_at?: string
          year_of_study?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          application_status: string
          created_at: string
          event_id: string
          id: string
          leader_user_id: string
          participant_type: string
          participant_type_other: string | null
          registration_id: string | null
          startup_domain: string
          startup_domain_other: string | null
          startup_stage: string
          submitted_at: string | null
          team_name: string
          team_size: number
          updated_at: string
        }
        Insert: {
          application_status?: string
          created_at?: string
          event_id: string
          id?: string
          leader_user_id: string
          participant_type: string
          participant_type_other?: string | null
          registration_id?: string | null
          startup_domain: string
          startup_domain_other?: string | null
          startup_stage: string
          submitted_at?: string | null
          team_name: string
          team_size: number
          updated_at?: string
        }
        Update: {
          application_status?: string
          created_at?: string
          event_id?: string
          id?: string
          leader_user_id?: string
          participant_type?: string
          participant_type_other?: string | null
          registration_id?: string | null
          startup_domain?: string
          startup_domain_other?: string | null
          startup_stage?: string
          submitted_at?: string | null
          team_name?: string
          team_size?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_leader_user_id_fkey"
            columns: ["leader_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_registration_id: { Args: never; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_judge: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// =============================================================================
// Helper Types & Enums
// =============================================================================

export type UserRole = 'participant' | 'admin' | 'judge';

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'verification_pending'
  | 'verified'
  | 'eligible'
  | 'ineligible'
  | 'under_review'
  | 'shortlisted'
  | 'not_shortlisted'
  | 'pitch_completed'
  | 'finalist'
  | 'winner';

export type ParticipantType = 'student_startup' | 'existing_startup' | 'other';

export type StartupStage = 'idea' | 'prototype' | 'mvp' | 'early_revenue' | 'growth';

export type StartupDomain =
  | 'ai_ml'
  | 'fintech'
  | 'healthtech'
  | 'edtech'
  | 'agritech'
  | 'sustainability'
  | 'ecommerce'
  | 'saas'
  | 'social_impact'
  | 'other';

export type EurekaRegistrationStatus = 'registered' | 'will_register';
export type VerificationStatus = 'pending' | 'verified' | 'failed';
export type PitchSlotStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export type Event = Database['public']['Tables']['events']['Row'];
export type User = Database['public']['Tables']['users']['Row'];
export type Team = Database['public']['Tables']['teams']['Row'];
export type TeamMember = Database['public']['Tables']['team_members']['Row'];
export type StartupProfile = Database['public']['Tables']['startup_profiles']['Row'];
export type EurekaVerification = Database['public']['Tables']['eureka_verifications']['Row'];
export type Declaration = Database['public']['Tables']['declarations']['Row'];
export type Judge = Database['public']['Tables']['judges']['Row'];
export type JudgeAssignment = Database['public']['Tables']['judge_assignments']['Row'];
export type PitchSlot = Database['public']['Tables']['pitch_slots']['Row'];
export type Score = Database['public']['Tables']['scores']['Row'];
export type Feedback = Database['public']['Tables']['feedback']['Row'];
export type Announcement = Database['public']['Tables']['announcements']['Row'];
export type AdminNote = Database['public']['Tables']['admin_notes']['Row'];
export type StatusHistory = Database['public']['Tables']['status_history']['Row'];
