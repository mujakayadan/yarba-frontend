import type { Portfolio } from '../types/models';
import type { Education as ParsedEducation, ParsedPortfolioData } from '../types/portfolio';
import api from './api';

export interface ParsedTranscriptResponse {
  education: ParsedEducation[];
  source_files: string[];
}

export const getUserPortfolio = async (): Promise<Portfolio> => {
  const response = await api.get('/portfolios/');
  return response.data;
};

export const getPortfolioById = async (portfolioId: string): Promise<Portfolio> => {
  const response = await api.get(`/portfolios/${portfolioId}`);
  return response.data;
};

export const createPortfolio = async (
  data: { profile_id?: string; portfolio_name?: string } & Record<string, unknown>
): Promise<Portfolio> => {
  const response = await api.post('/portfolios/', data);
  return response.data;
};

export const createPortfolioFromParsedData = async (
  data: ParsedPortfolioData
): Promise<Portfolio> => {
  const response = await api.post('/portfolios/', data);
  return response.data;
};

export const patchPortfolio = async (
  portfolioId: string,
  data: Partial<ParsedPortfolioData>
): Promise<Portfolio> => {
  const response = await api.patch(`/portfolios/${portfolioId}`, data);
  return response.data;
};

const patchSection = async <T>(
  portfolioId: string,
  section: string,
  payload: T
): Promise<Portfolio> => {
  const response = await api.patch(`/portfolios/${portfolioId}/${section}`, payload);
  return response.data;
};

export const updateCareerSummary = (
  portfolioId: string,
  careerSummary: {
    job_titles: string[];
    years_of_experience: string;
    default_summary: string;
  }
): Promise<Portfolio> => patchSection(portfolioId, 'career-summary', careerSummary);

export const updateSkills = (
  portfolioId: string,
  skills: Array<{ category: string; skills: string[] }>
): Promise<Portfolio> => patchSection(portfolioId, 'skills', skills);

export const updateWorkExperience = (
  portfolioId: string,
  workExperience: Array<{
    job_title: string;
    company: string;
    location: string;
    start_date: string;
    end_date: string;
    current: boolean;
    responsibilities: string[];
  }>
): Promise<Portfolio> => patchSection(portfolioId, 'work-experience', workExperience);

export const updateEducation = (
  portfolioId: string,
  education: Array<{
    degree_type: string;
    degree: string;
    university_name: string;
    time: string;
    location: string;
    GPA: string;
    transcript: string[];
  }>
): Promise<Portfolio> => patchSection(portfolioId, 'education', education);

export const updateProjects = (
  portfolioId: string,
  projects: Array<{
    name: string;
    bullet_points: string[];
    date: string;
    link?: string;
  }>
): Promise<Portfolio> => patchSection(portfolioId, 'projects', projects);

export const updateCertifications = (
  portfolioId: string,
  certifications: Array<{
    name: string;
    issuer: string;
    date: string;
    url?: string;
    description?: string;
  }>
): Promise<Portfolio> => patchSection(portfolioId, 'certifications', certifications);

export const updateAwards = (
  portfolioId: string,
  awards: Array<{ name: string; explanation: string }>
): Promise<Portfolio> => patchSection(portfolioId, 'awards', awards);

export const updatePublications = (
  portfolioId: string,
  publications: Array<{
    name: string;
    publisher: string;
    link: string;
    time: string;
  }>
): Promise<Portfolio> => patchSection(portfolioId, 'publications', publications);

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
