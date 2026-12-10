import type { AbuseReportRequest, AbuseReportResponse } from '../types/models';
import api from './api';

export const submitAbuseReport = async (
  request: AbuseReportRequest
): Promise<AbuseReportResponse> => {
  const response = await api.post<AbuseReportResponse>('/public/portfolio/reports', request);
  return response.data;
};
