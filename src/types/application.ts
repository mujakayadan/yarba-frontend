import type { components } from './api.generated';

type Schemas = components['schemas'];

export type GenderIdentity = Schemas['GenderIdentity'];
export type VeteranStatus = Schemas['VeteranStatus'];
export type DisabilityStatus = Schemas['DisabilityStatus'];
export type Demographics = Schemas['Demographics'];
export type ApplyCredentialsStatus = Schemas['ApplyCredentialsStatus'];
export type DemographicConsent = Schemas['DemographicConsent'];

export interface WorkEligibility {
  authorized_to_work: boolean | null;
  requires_sponsorship: boolean | null;
  over_18: boolean | null;
  willing_to_relocate: boolean | null;
}

export interface LogisticsPreferences {
  desired_salary: string | null;
  earliest_start_date: string | null;
  notice_period: string | null;
  referral_source: string | null;
}

export interface ApplicationPreferences {
  work_eligibility: WorkEligibility;
  logistics: LogisticsPreferences;
  demographic_consent: DemographicConsent;
}

export const MANUAL_APPLICATION_STATUSES = [
  'saved',
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'withdrawn',
] as const;

export const AUTOMATION_APPLICATION_STATUSES = [
  'draft',
  'preview_ready',
  'submitted',
  'failed',
  'skipped',
] as const;

export type ManualApplicationStatus = (typeof MANUAL_APPLICATION_STATUSES)[number];
export type AutomationApplicationStatus = (typeof AUTOMATION_APPLICATION_STATUSES)[number];
export type ApplicationStatus = Schemas['JobApplicationResponse']['status'];

export type JobApplication = Schemas['JobApplicationResponse'];
export type ApplicationCreateRequest = Schemas['JobApplicationCreate'];
export type ApplicationUpdateRequest = Schemas['JobApplicationUpdate'];
export type PaginatedJobApplications = Schemas['PaginatedJobApplicationResponse'];

export type AgentTokenScope =
  | 'jobs:extract'
  | 'resumes:read'
  | 'resumes:write'
  | 'cover_letters:read'
  | 'cover_letters:write'
  | 'profiles:read'
  | 'profiles:write'
  | 'portfolios:write'
  | 'applications:read'
  | 'applications:write'
  | 'applications:demographics:read'
  | 'applications:credentials:read';

export interface AgentTokenInfo {
  id: string;
  label: string;
  scopes: AgentTokenScope[];
  is_active: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  created_at: string;
}

export interface AgentTokenCreated extends AgentTokenInfo {
  raw_token: string;
}

export interface AgentTokenCreateRequest {
  label: string;
  scopes: AgentTokenScope[];
  expires_in_days?: number | null;
}

export const AGENT_TOKEN_SCOPES: readonly {
  value: AgentTokenScope;
  label: string;
  description: string;
}[] = [
  {
    value: 'applications:read',
    label: 'Read applications',
    description: 'List and view job application records',
  },
  {
    value: 'applications:write',
    label: 'Write applications',
    description: 'Create, update, and prepare applications',
  },
  {
    value: 'applications:demographics:read',
    label: 'Read demographics',
    description: 'Access encrypted EEO data for autofill (requires your consent)',
  },
  {
    value: 'applications:credentials:read',
    label: 'Read apply credentials',
    description: 'Access your stored careers-site password for automated account sign-in',
  },
  {
    value: 'jobs:extract',
    label: 'Extract jobs',
    description: 'Parse job descriptions from URLs',
  },
  {
    value: 'resumes:read',
    label: 'Read resumes',
    description: 'View resume content and PDFs',
  },
  {
    value: 'resumes:write',
    label: 'Write resumes',
    description: 'Create and update tailored resumes',
  },
  {
    value: 'cover_letters:read',
    label: 'Read cover letters',
    description: 'View cover letter content',
  },
  {
    value: 'cover_letters:write',
    label: 'Write cover letters',
    description: 'Create and update cover letters',
  },
  {
    value: 'profiles:read',
    label: 'Read profile',
    description: 'Access personal information for autofill',
  },
  {
    value: 'profiles:write',
    label: 'Write profile & portfolio',
    description: 'Update personal info, life story, and full portfolio sections via MCP',
  },
  {
    value: 'portfolios:write',
    label: 'Write portfolio entries',
    description: 'Upsert projects, publications, and portfolio sections from CI or MCP agents',
  },
] as const;

export const DEFAULT_AGENT_TOKEN_SCOPES: AgentTokenScope[] = [
  'applications:read',
  'applications:write',
  'jobs:extract',
  'resumes:read',
  'profiles:read',
];
