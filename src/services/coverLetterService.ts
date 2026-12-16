import axios from 'axios';
import type { CoverLetter, CoverLetterCreateRequest } from '../types/models';
import { ApiRequestError, extractBlobErrorMessage } from '../utils/apiErrors';
import api from './api';

export const getCoverLetters = async (
  template_id?: string,
  resume_id?: string,
  skip = 0,
  limit = 10,
  sort_by = 'updated_desc'
): Promise<{ items: CoverLetter[]; total: number }> => {
  const params = new URLSearchParams({
    skip: skip.toString(),
    limit: limit.toString(),
    sort_by,
  });
  if (template_id) params.append('template_id', template_id);
  if (resume_id) params.append('resume_id', resume_id);
  const response = await api.get(`/cover-letters?${params.toString()}`);
  return response.data;
};

export const getCoverLetterById = async (id: string): Promise<CoverLetter> => {
  const response = await api.get(`/cover-letters/${id}`);
  return response.data;
};

export const createCoverLetter = async (data: CoverLetterCreateRequest): Promise<CoverLetter> => {
  const response = await api.post('/cover-letters', data);
  return response.data;
};

export const duplicateCoverLetter = async (id: string): Promise<CoverLetter> => {
  const response = await api.post(`/cover-letters/${id}/duplicate`);
  return response.data;
};

export const updateCoverLetter = async (
  id: string,
  data: { template_id?: string; content?: string }
): Promise<CoverLetter> => {
  const response = await api.patch(`/cover-letters/${id}`, data);
  return response.data;
};

export const deleteCoverLetter = async (id: string): Promise<void> => {
  await api.delete(`/cover-letters/${id}`);
};

export const generateCoverLetterContent = async (
  id: string,
  regenerate = false
): Promise<CoverLetter> => {
  const query = regenerate ? '?regenerate=true' : '';
  const response = await api.post(`/cover-letters/${id}/generate${query}`);
  return response.data;
};

export const generateCoverLetterPdf = async (
  id: string,
  timeout = 30
): Promise<{ pdf_url: string }> => {
  const response = await api.post(`/cover-letters/${id}/pdf?timeout=${timeout}`);
  return response.data;
};

export const downloadCoverLetterPdf = async (id: string): Promise<Blob> => {
  try {
    const response = await api.get(`/cover-letters/${id}/pdf/download`, {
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
