import type { Portfolio } from '../types/models';
import type {
  ParsedPortfolioData,
  ParsedTranscriptResponse,
  PortfolioSection,
} from '../types/portfolio';
import api from './api';

export const getUserPortfolio = async (): Promise<Portfolio> => {
  const response = await api.get<Portfolio>('/portfolios/');
  return response.data;
};

export const getPortfolioById = async (portfolioId: string): Promise<Portfolio> => {
  const response = await api.get<Portfolio>(`/portfolios/${portfolioId}`);
  return response.data;
};

export const createPortfolio = async (data: {
  profile_id?: string;
  sections: PortfolioSection[];
}): Promise<Portfolio> => {
  const response = await api.post<Portfolio>('/portfolios/', data);
  return response.data;
};

export const createPortfolioFromParsedData = async (
  data: ParsedPortfolioData & { profile_id?: string }
): Promise<Portfolio> => {
  const response = await api.post<Portfolio>('/portfolios/', data);
  return response.data;
};

export const patchPortfolio = async (
  portfolioId: string,
  data: Partial<ParsedPortfolioData>
): Promise<Portfolio> => {
  const response = await api.patch<Portfolio>(`/portfolios/${portfolioId}`, data);
  return response.data;
};

export const updatePortfolioSections = async (
  portfolioId: string,
  sections: PortfolioSection[]
): Promise<Portfolio> => {
  const response = await api.put<Portfolio>(`/portfolios/${portfolioId}/sections`, sections);
  return response.data;
};

export const parsePortfolioDocument = async (file: File): Promise<ParsedPortfolioData> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post<ParsedPortfolioData>('/portfolios/parse-document', formData);
  return response.data;
};

export const parsePortfolioDocuments = async (files: File[]): Promise<ParsedPortfolioData> => {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const response = await api.post<ParsedPortfolioData>('/portfolios/parse-documents', formData);
  return response.data;
};

export const parseTranscriptDocuments = async (
  files: File[]
): Promise<ParsedTranscriptResponse> => {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const response = await api.post<ParsedTranscriptResponse>(
    '/portfolios/parse-transcript',
    formData
  );
  return response.data;
};

export interface GeneratePortfolioSkillsResponse {
  section: PortfolioSection;
  portfolio?: Portfolio | null;
}

export const generatePortfolioSkills = async (payload?: {
  sections?: PortfolioSection[];
  apply?: boolean;
}): Promise<GeneratePortfolioSkillsResponse> => {
  const response = await api.post<GeneratePortfolioSkillsResponse>(
    '/portfolios/generate-skills',
    payload ?? {}
  );
  return response.data;
};

export type BulletIssueKind =
  | 'too_short'
  | 'too_long'
  | 'multi_sentence'
  | 'weak_verb'
  | 'fluff'
  | 'low_specificity'
  | 'formatting'
  | 'broken_grammar'
  | 'duplicate'
  | 'entry_bullet_count';

export type BulletIssueSeverity = 'error' | 'warning' | 'info';

export interface BulletIssue {
  kind: BulletIssueKind;
  severity: BulletIssueSeverity;
  message: string;
  match: string | null;
}

export interface BulletAuditResult {
  index: number;
  text: string;
  word_count: number;
  score: number;
  issues: BulletIssue[];
}

export interface EntryAuditResult {
  entry_index: number;
  title: string;
  subtitle: string;
  source_key: string | null;
  bullet_count: number;
  score: number;
  issues: BulletIssue[];
  bullets: BulletAuditResult[];
}

export interface SectionAuditResult {
  section_id: string;
  title: string;
  layout: string;
  entry_count: number;
  bullet_count: number;
  score: number;
  entries: EntryAuditResult[];
}

export interface PortfolioBulletAuditResponse {
  overall_score: number;
  total_bullets: number;
  total_issues: number;
  issue_counts: Record<string, number>;
  sections: SectionAuditResult[];
}

export interface PolishBulletsRequest {
  entry_title: string;
  bullets: string[];
  context?: string | null;
}

export interface PolishBulletsResponse {
  original_bullets: string[];
  polished_bullets: string[];
  before_score: number;
  after_score: number;
  before_audit: EntryAuditResult;
  after_audit: EntryAuditResult;
}

export interface GitHubImportRequest {
  github_username_or_url: string;
  repo_names?: string[] | null;
  max_repos?: number;
  apply?: boolean;
}

export interface GitHubImportCandidate {
  source_key: string;
  title: string;
  subtitle: string;
  period: string;
  url: string | null;
  meta: string;
  description: string;
  bullets: string[];
  already_exists: boolean;
  bullet_audit: EntryAuditResult;
}

export interface GitHubImportResponse {
  login: string;
  candidates: GitHubImportCandidate[];
  applied_count: number;
}

export const auditPortfolioBullets = async (
  sections?: PortfolioSection[]
): Promise<PortfolioBulletAuditResponse> => {
  const response = await api.post<PortfolioBulletAuditResponse>(
    '/portfolios/audit-bullets',
    sections ? { sections } : {}
  );
  return response.data;
};

export const polishPortfolioBullets = async (
  payload: PolishBulletsRequest
): Promise<PolishBulletsResponse> => {
  const response = await api.post<PolishBulletsResponse>('/portfolios/polish-bullets', payload);
  return response.data;
};

export const importGitHubRepos = async (
  payload: GitHubImportRequest
): Promise<GitHubImportResponse> => {
  const response = await api.post<GitHubImportResponse>('/portfolios/import/github', payload);
  return response.data;
};
