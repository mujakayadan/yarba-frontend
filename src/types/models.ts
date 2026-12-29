import type { components } from './api.generated';
import type { PortfolioSection } from './portfolio';

type Schemas = components['schemas'];

export interface User {
  id: string;
  username: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  email_verified?: boolean;
  auth_provider?: string;
  last_login?: string;
  last_active?: string;
  // Extended profile fields
  full_name?: string;
  bio?: string;
  job_title?: string;
  company?: string;
  location?: string;
  phone?: string;
  website?: string;
  avatar_url?: string;
  current_setup_step?: number;
}

// Profile Interface
export interface Profile {
  _id: string;
  user_id: string;
  user: User | null;
  personal_information: {
    full_name: string;
    email: string;
    phone?: string;
    address?: string;
    website?: string;
    linkedin?: string;
    github?: string;
    calendly_url?: string;
  };
  profile_picture_key?: string;
  signature_key?: string;
  life_story?: string;
  api_keys?: Record<string, unknown>;
  prompt_preferences?: {
    selection_mode?: 'dynamic' | 'manual';
    project?: {
      max_projects: number;
      bullet_points_per_project: number;
    };
    work_experience?: {
      max_jobs: number;
      bullet_points_per_job: number;
    };
    skills?: {
      max_categories: number;
      min_per_category: number;
      max_per_category: number;
    };
    career_summary?: {
      min_words: number;
      max_words: number;
    };
    education?: {
      max_entries: number;
      max_courses: number;
    };
    cover_letter?: {
      paragraphs: number;
      target_age: number;
    };
    awards?: {
      max_awards: number;
    };
    publications?: {
      max_publications: number;
    };
  };
  system_preferences?: {
    features?: {
      check_clearance: boolean;
      auto_save: boolean;
      /** @deprecated Use theme_mode; kept in sync when saving preferences */
      dark_mode: boolean;
      theme_mode?: 'default' | 'light' | 'dark';
    };
    notifications?: Record<string, unknown>;
    privacy?: Record<string, unknown>;
    llm?: {
      model_name: string;
      temperature: number;
    };
    templates?: {
      default_cover_letter_template_id: string;
      default_resume_template_id: string;
    };
  };
  llm_usage?: {
    total_tokens: number;
    total_input_tokens: number;
    total_output_tokens: number;
    total_cost: number;
    usage_by_model?: Record<string, { tokens: number; cost: number }>;
    usage_by_operation?: Record<string, { tokens: number; cost: number }>;
    monthly_quota?: number | null;
    monthly_cost_limit?: number | null;
    last_used: string;
    current_month_tokens: number;
    current_month_cost: number;
    monthly_history?: Record<string, { tokens: number; cost: number }>;
  };
  created_at: string;
  updated_at: string;
}

// Portfolio Interface
export interface Portfolio {
  _id: string;
  user_id: string;
  profile_id?: string | null;
  sections: PortfolioSection[];
  created_at: string;
  updated_at: string;
}

export type ResumeMatchAnalysis = Schemas['MatchAnalysis'];

// Resume Interface
export interface Resume {
  id: string;
  user_id: string;
  profile_id: string;
  portfolio_id: string;
  title: string;
  template_id: string;
  target_pages?: 1 | 2 | null;
  layout_density?: 'normal' | 'compact';
  job_title?: string;
  company_name?: string;
  job_description?: string;
  job_description_url?: string; // Optional URL for the job description
  content?: {
    personal_information?: {
      full_name?: string;
      email?: string;
      phone?: string;
      address?: string;
      website?: string;
      linkedin?: string;
      github?: string;
    };
    sections?: PortfolioSection[];
  };
  match_analysis?: ResumeMatchAnalysis | null;
  latex_content?: string; // The generated LaTeX source code
  pdf_path?: string; // Path to the generated PDF file
  version: number; // Version number for tracking revisions
  is_cover_letter: boolean; // Should be false for Resume objects
  created_at: string;
  updated_at: string;
}

// Cover Letter Interface
export interface CoverLetter {
  id: string;
  user_id: string;
  profile_id: string;
  portfolio_id: string;
  resume_id: string;
  template_id: string;
  content: string;
  has_pdf: boolean;
  llm_usage?: unknown;
  created_at: string;
  updated_at: string;
}

// API Request/Response Interfaces
export interface RegisterRequest {
  email: string;
  password: string;
  legal_acceptance: LegalAcceptanceRequest;
}

export interface PasswordCredentialsRequest {
  email: string;
  password: string;
  legal_acceptance?: LegalAcceptanceRequest;
}

export type LegalAcceptanceSurface =
  | 'password_registration'
  | 'google_oauth'
  | 'apple_oauth'
  | 'settings_reacceptance';

export interface LegalAcceptanceRequest {
  terms_version: string;
  acceptable_use_version: string;
  privacy_version: string;
  ai_data_use_version: string;
  terms_accepted: true;
  acceptable_use_accepted: true;
  privacy_acknowledged: true;
  ai_data_use_acknowledged: true;
  minimum_age_confirmed: true;
  acceptance_surface: LegalAcceptanceSurface;
}

export interface LegalAcceptanceStatus {
  requires_acceptance: boolean;
  current_versions: Record<'terms' | 'acceptable_use' | 'privacy' | 'ai_data_use', string>;
  accepted_versions: Partial<
    Record<'terms' | 'acceptable_use' | 'privacy' | 'ai_data_use', string>
  >;
}

export type ForgotPasswordRequest = Schemas['PasswordResetRequest'];
export type ResetPasswordRequest = Schemas['PasswordResetConfirmRequest'];
export type RequestVerificationRequest = Schemas['PasswordResetRequest'];
export type ConfirmVerificationRequest = Schemas['ActionTokenConfirmRequest'];
export type ChangePasswordRequest = Schemas['ChangePasswordRequest'];

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user?: User;
  isNewUser?: boolean;
  is_new_user?: boolean;
  registration_resumed?: boolean;
  current_setup_step?: number;
}

export interface PasswordAuthResponse {
  user: User;
  access_token: string;
  token_type: string;
  access_token_expires_in: number;
  is_new_user: boolean;
  current_setup_step: number;
  registration_resumed: boolean;
}

export type OAuthProvider = 'google' | 'apple';

export type OAuthNonceResponse = Schemas['OAuthNonceResponse'];
export type GoogleOAuthExchangeRequest = Schemas['GoogleOAuthRequest'];
export type AppleOAuthExchangeRequest = Schemas['AppleOAuthRequest'];
export type AuthActionResponse = Schemas['MessageResponse'];
export type AbuseReportCategory = Schemas['AbuseReportCategory'];
export type AbuseReportRequest = Schemas['AbuseReportRequest'];
export type AbuseReportResponse = Schemas['AbuseReportResponse'];
export type AccountExportStatus = Schemas['AccountExportStatus'];
export type AccountDeletionStatus = Schemas['AccountDeletionStatus'];
export type AccountDeletionRequest = Schemas['AccountDeletionRequestBody'];

export interface ApiErrorResponse {
  status?: string;
  message?: string;
  error_code?: string;
  detail?: unknown;
}

export interface ResumeCreateRequest {
  job_description: string;
  job_description_url?: string; // Optional URL for the job description
  template_id?: string;
  target_pages?: 1 | 2 | null;
}

export interface ResumeFitPagesResponse {
  resume: Resume;
  target_pages: 1 | 2;
  actual_pages: number;
  last_page_fill_ratio: number;
  layout_density: 'normal' | 'compact';
  iterations: number;
  status: 'already_fitted' | 'fitted_compact' | 'fitted' | 'best_effort';
  message: string;
}

export interface CoverLetterCreateRequest {
  resume_id: string;
  template_id?: string;
  generate_pdf?: boolean;
}

export type ResumeForSelection = Schemas['ResumeSelectionItem'];
export type ResumesForSelectionResponse = Schemas['ResumeSelectionList'];
export type UpdateSetupProgressRequest = Schemas['UpdateSetupProgressRequest'];
export type UserSetupProgressResponse = Schemas['UserSetupProgressResponse'];
export type DeploymentStatus = Schemas['DeploymentStatus'];
export type WebsitePublicationAcknowledgement = Schemas['WebsitePublicationAcknowledgement'];
export type SubdomainAvailabilityResponse = Schemas['SubdomainAvailabilityResponse'];
export type PortfolioChatMessage = Schemas['PortfolioChatMessageResponse'];
export type PortfolioChatConversationSummary = Schemas['PortfolioChatConversationSummary'];
export type PortfolioChatStats = Schemas['PortfolioChatStats'];
export type PortfolioChatConversationListResponse =
  Schemas['PortfolioChatConversationListResponse'];
export type PortfolioChatConversationDetailResponse =
  Schemas['PortfolioChatConversationDetailResponse'];

export type BlogTheme = 'editorial' | 'minimal-mono' | 'dark-technical' | 'classic-academic';

export interface BlogPost {
  slug: string;
  title: string;
  summary: string;
  content: string;
  published_at: string;
  tags: string[];
  published: boolean;
}

export interface PortfolioAnalyticsSummary {
  days: number;
  subdomain?: string | null;
  total_views: number;
  unique_sessions: number;
  pdf_downloads: number;
  doi_clicks: number;
  repo_clicks: number;
  project_clicks: number;
  blog_cta_clicks: number;
  chat_opens: number;
  contact_submits: number;
  by_site: Record<string, number>;
  by_event: Record<string, number>;
  top_pages: Array<{
    path: string;
    site: 'portfolio' | 'blog';
    views: number;
    unique_sessions: number;
  }>;
  top_targets: Array<{
    target: string;
    event: string;
    site: 'portfolio' | 'blog';
    count: number;
  }>;
  daily_views: Array<{ date: string; views: number }>;
  recent_activity: Array<{
    site: 'portfolio' | 'blog';
    event: string;
    path: string;
    target?: string | null;
    referrer?: string | null;
    metadata: Record<string, string | number | boolean>;
    created_at: string;
  }>;
}

export interface PortfolioWebsiteConfig {
  theme: string; // default: modern
  primary_color: string; // hex color, default: brand primary (#3F72AF)
  secondary_color: string; // hex color, default: brand text primary (#2D3748)
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string[];
  social_media_enabled: boolean; // default: true
  enabled_sections: string[]; // e.g., about, experience, education, skills, projects, contact
  section_order: string[]; // same as enabled_sections, defining display order
  contact_form_enabled: boolean; // default: true
  chatbot_enabled?: boolean; // default: false
  chatbot_welcome_message?: string | null;
  chatbot_store_conversations?: boolean; // default: false
  analytics_enabled?: boolean; // default: true
  blog_enabled?: boolean; // default: false
  blog_theme?: BlogTheme;
  blog_title?: string | null;
  blog_tagline?: string | null;
  blog_posts?: BlogPost[];
}

export interface PortfolioWebsiteResponse {
  website_url: string;
  subdomain: string;
  deployment_status: DeploymentStatus;
  moderation_status: 'active' | 'under_review' | 'suspended';
  moderation_message?: string | null;
  suspended_at?: string | null;
  config: PortfolioWebsiteConfig;
  last_updated: string;
}
