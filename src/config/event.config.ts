/**
 * RISExEureka! Authoritative Event Configuration
 * Centralized configuration constants for dates, limits, codes, and feature flags per PRD.
 */

export const EVENT_CONFIG = {
  // Brand & Metadata
  NAME: 'RISExEureka!',
  TITLE: 'Campus Pitching Competition 2026',
  COLLEGE: 'Narasaraopeta Engineering College (Autonomous)',
  ORGANIZER: 'RISE Technology Business Incubator (TBI) in collaboration with Eureka! IIT Bombay',

  // Critical Dates (All times in IST: UTC+05:30)
  REGISTRATION_START: '2026-08-01T00:00:00+05:30',
  REGISTRATION_DEADLINE: '2026-09-30T23:59:59+05:30',
  PITCH_DATE: '2026-10-05',
  RESULTS_DATE: '2026-10-06',

  // Referral Requirement
  REQUIRED_NEC_ID: 'NEC2685106',
  EUREKA_PORTAL_URL: 'https://www.ecell.in/eureka',

  // Team & Pitch Limits
  MIN_TEAM_SIZE: 1,
  MAX_TEAM_SIZE: 3,
  PITCH_DURATION_MINUTES: 2,
  QA_DURATION_MINUTES: 3,
  MIN_SHORTLIST_TARGET: 20,

  // Logistics
  VENUE: 'Auditorium Main Stage, NEC Campus, Narasaraopet',
  CONTACT_EMAIL: 'rise@nrtec.ac.in',
  CONTACT_PHONE: '+91 8647 239900',

  // Scoring Weights / Rubric
  RUBRIC: [
    { key: 'problem_need', label: '1. Problem & Market Need', max: 10, desc: 'Severity and clarity of customer pain point' },
    { key: 'innovation_usp', label: '2. Innovation & USP', max: 10, desc: 'Distinctiveness, defensibility, and technological novelty' },
    { key: 'solution', label: '3. Solution & Execution', max: 10, desc: 'Efficacy, completeness of MVP/prototype, UX feasibility' },
    { key: 'market_potential', label: '4. Market Opportunity', max: 10, desc: 'TAM/SAM/SOM expansion potential and reachable audience' },
    { key: 'business_model', label: '5. Business Model', max: 10, desc: 'Monetization streams, unit economics, pricing strategy' },
    { key: 'feasibility', label: '6. Feasibility & Scalability', max: 10, desc: 'Execution capacity, roadmap viability, operational scale' },
    { key: 'pitch_quality', label: '7. Pitch Quality (2-Min)', max: 10, desc: 'Storytelling, slide design, pacing, clarity, time management' },
    { key: 'qa_score', label: '8. Q&A Defense (3-Min)', max: 10, desc: 'Composure, domain depth, jury inquiry handling' },
  ],
  MAX_TOTAL_SCORE: 80,

  // Supported Domains
  DOMAINS: [
    { value: 'ai_ml', label: 'AI / Machine Learning' },
    { value: 'fintech', label: 'FinTech' },
    { value: 'healthtech', label: 'HealthTech / MedTech' },
    { value: 'edtech', label: 'EdTech' },
    { value: 'agritech', label: 'AgriTech' },
    { value: 'sustainability', label: 'Sustainability / CleanTech' },
    { value: 'ecommerce', label: 'E-Commerce / Retail' },
    { value: 'saas', label: 'Enterprise / B2B SaaS' },
    { value: 'social_impact', label: 'Social Impact' },
    { value: 'other', label: 'Other' },
  ] as const,

  // Supported Stages
  STAGES: [
    { value: 'idea', label: 'Idea / Conceptual' },
    { value: 'prototype', label: 'Working Prototype' },
    { value: 'mvp', label: 'Minimum Viable Product (MVP)' },
    { value: 'early_revenue', label: 'Early Revenue / Traction' },
    { value: 'growth', label: 'Growth / Scaling' },
  ] as const,

  // Feature Flags
  FEATURES: {
    REGISTRATION_OPEN: true,
    ALLOW_PITCH_DECK_UPDATES: true,
    SHOW_PUBLIC_PITCH_SCHEDULE: false,
    RESULTS_PUBLISHED_DEFAULT: false,
  },
} as const;

/**
 * Checks if the authoritative registration deadline has passed.
 * Optional parameter allows testing against a simulated reference date.
 */
export function isRegistrationClosed(referenceDate?: Date): boolean {
  const deadline = new Date(EVENT_CONFIG.REGISTRATION_DEADLINE);
  const now = referenceDate || new Date();
  return now.getTime() > deadline.getTime();
}
