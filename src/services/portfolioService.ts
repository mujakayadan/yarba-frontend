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
