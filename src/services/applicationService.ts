import type {
  ApplicationCreateRequest,
  ApplicationUpdateRequest,
  JobApplication,
  PaginatedJobApplications,
} from '../types/application';
import api from './api';

export type ApplicationListParams = {
  skip?: number;
  limit?: number;
  status?: string;
};

export const listApplications = async (
  params: ApplicationListParams = {}
): Promise<PaginatedJobApplications> => {
  const { skip = 0, limit = 20, status } = params;
  const searchParams = new URLSearchParams({
    skip: String(skip),
    limit: String(limit),
  });
  if (status) {
    searchParams.set('status', status);
  }
  const response = await api.get(`/applications?${searchParams.toString()}`);
  return response.data;
};

export const createApplication = async (
  data: ApplicationCreateRequest
): Promise<JobApplication> => {
  const response = await api.post('/applications', data);
  return response.data;
};

export const updateApplication = async (
  id: string,
  data: ApplicationUpdateRequest
): Promise<JobApplication> => {
  const response = await api.patch(`/applications/${id}`, data);
  return response.data;
};
