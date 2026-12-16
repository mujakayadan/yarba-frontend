import axios from 'axios';
import type {
  Resume,
  ResumeCreateRequest,
  ResumeFitPagesResponse,
  ResumesForSelectionResponse,
} from '../types/models';
import { ApiRequestError, extractBlobErrorMessage } from '../utils/apiErrors';
import api from './api';

export interface JobExtractionDetails {
  title?: string;
  description?: string;
  extraction_time?: string;
  extraction_metadata?: {
    source_type?: string;
    [key: string]: unknown;
  };
}

export const getResumes = async (
  skip = 0,
  limit = 10,
  search_term?: string,
  template_id?: string,
  sort_by = 'updated_desc'
): Promise<{ items: Resume[]; total: number }> => {
  const params = new URLSearchParams({
    skip: skip.toString(),
    limit: limit.toString(),
    sort_by,
  });
  if (search_term) params.append('search_term', search_term);
  if (template_id) params.append('template_id', template_id);

  const response = await api.get(`/resumes?${params.toString()}`);
  if (
    response.data &&
    Array.isArray(response.data.items) &&
    typeof response.data.total === 'number'
  ) {
    return response.data;
  }
  if (Array.isArray(response.data)) {
    return { items: response.data, total: response.data.length };
  }
  return { items: [], total: 0 };
};

export const getResumeById = async (id: string): Promise<Resume> => {
  const response = await api.get(`/resumes/${id}`);
  return response.data;
};

export const createResume = async (data: ResumeCreateRequest): Promise<Resume> => {
  const requestData: ResumeCreateRequest & { generate_pdf: boolean } = {
    job_description: data.job_description,
    generate_pdf: true,
    ...(data.job_description_url ? { job_description_url: data.job_description_url } : {}),
    ...(data.template_id ? { template_id: data.template_id } : {}),
    ...(data.target_pages ? { target_pages: data.target_pages } : {}),
  };
  const response = await api.post('/resumes', requestData);
  return response.data;
};

export const fitResumePages = async (
  resumeId: string,
  targetPages: 1 | 2
): Promise<ResumeFitPagesResponse> => {
  const response = await api.post(`/resumes/${resumeId}/fit-pages`, {
    target_pages: targetPages,
  });
  return response.data;
};

export const duplicateResume = async (id: string): Promise<Resume> => {
  const response = await api.post(`/resumes/${id}/duplicate`);
  return response.data;
};

export const updateResume = async (id: string, data: Partial<Resume>): Promise<Resume> => {
  const response = await api.put(`/resumes/${id}`, data);
  return response.data;
};

export const deleteResume = async (id: string): Promise<void> => {
  await api.delete(`/resumes/${id}`);
};

export const getResumePdf = async (
  id: string,
  timeout = 30,
  force = false
): Promise<Blob | { pdf_url: string }> => {
  const query = `timeout=${timeout}${force ? '&force=true' : ''}`;
  try {
    const response = await api.get(`/resumes/${id}/pdf?${query}`);
    if (
      response.data &&
      typeof response.data === 'object' &&
      'pdf_url' in response.data &&
      response.data.pdf_url
    ) {
      return response.data;
    }
    const blobResponse = await api.get(`/resumes/${id}/pdf?${query}`, {
      responseType: 'blob',
    });
    return blobResponse.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const message = await extractBlobErrorMessage(
        error.response.data,
        error.response.status,
        'Failed to load PDF. Please try again.'
      );
      throw new ApiRequestError(message, { status: error.response.status });
    }
    throw error;
  }
};

export const downloadResumePdf = async (id: string, timeout = 30): Promise<Blob> => {
  try {
    const response = await api.get(`/resumes/${id}/pdf/download?timeout=${timeout}`, {
      responseType: 'blob',
    });
    return response.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const message = await extractBlobErrorMessage(
        error.response.data,
        error.response.status,
        'Failed to download PDF. Please try again.'
      );
      throw new ApiRequestError(message, { status: error.response.status });
    }
    throw error;
  }
};

export const regenerateResumeContent = async (
  resumeId: string,
  generatePdf = false
): Promise<Resume> => {
  const response = await api.post(`/resumes/${resumeId}/regenerate`, null, {
    params: { generate_pdf: generatePdf },
  });
  return response.data;
};

export const getResumesForSelection = async (
  sortBy?: string
): Promise<ResumesForSelectionResponse> => {
  const query = sortBy ? `?sort_by=${encodeURIComponent(sortBy)}` : '';
  const response = await api.get(`/resumes/list-for-selection${query}`);
  return response.data;
};

export const extractJobDetails = async (url: string): Promise<JobExtractionDetails> => {
  const response = await api.post(`/jobs/extract?url=${encodeURIComponent(url)}`);
  return response.data;
};
