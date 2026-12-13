import { LEGAL_VERSION } from '../content/legalDocuments';
import type {
  PortfolioAnalyticsSummary,
  PortfolioChatConversationDetailResponse,
  PortfolioChatConversationListResponse,
  PortfolioWebsiteConfig,
  PortfolioWebsiteResponse,
  SubdomainAvailabilityResponse,
  WebsitePublicationAcknowledgement,
} from '../types/models';
import api from './api';

const API_BASE_URL = '/portfolio-websites';

export const createPortfolioWebsite = async (
  config: PortfolioWebsiteConfig,
  customSubdomain?: string,
  forceRebuild = false
): Promise<PortfolioWebsiteResponse> => {
  const params = customSubdomain ? { custom_subdomain: customSubdomain } : {};
  const publicationAcknowledgement: WebsitePublicationAcknowledgement = {
    acceptable_use_version: LEGAL_VERSION,
    rights_confirmed: true,
  };
  const response = await api.post<PortfolioWebsiteResponse>(
    `${API_BASE_URL}/create`,
    {
      config,
      force_rebuild: forceRebuild,
      publication_acknowledgement: publicationAcknowledgement,
    },
    { params }
  );
  return response.data;
};

export const getPortfolioWebsite = async (): Promise<PortfolioWebsiteResponse | null> => {
  try {
    const response = await api.get<PortfolioWebsiteResponse>(`${API_BASE_URL}/`, {
      params: { _: Date.now() },
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    });
    return response.data ?? null;
  } catch (error: unknown) {
    if (
      error &&
      typeof error === 'object' &&
      'response' in error &&
      (error as { response?: { status?: number } }).response?.status === 404
    ) {
      return null;
    }
    throw error;
  }
};

export const updateWebsiteConfig = async (
  config: Partial<PortfolioWebsiteConfig>,
  forceRebuild = false
): Promise<PortfolioWebsiteResponse> => {
  const response = await api.put<PortfolioWebsiteResponse>(`${API_BASE_URL}/config`, {
    config,
    force_rebuild: forceRebuild,
  });
  return response.data;
};

export const deployPortfolioWebsite = async (
  forceRebuild = false,
  cleanDeploy = false
): Promise<PortfolioWebsiteResponse> => {
  const params: Record<string, boolean> = {};
  if (forceRebuild) params.force_rebuild = true;
  if (cleanDeploy) params.clean_deploy = true;
  const response = await api.post<PortfolioWebsiteResponse>(`${API_BASE_URL}/deploy`, null, {
    params,
  });
  return response.data;
};

export const checkSubdomainAvailability = async (
  subdomain: string
): Promise<SubdomainAvailabilityResponse> => {
  const response = await api.get<SubdomainAvailabilityResponse>(
    `${API_BASE_URL}/subdomain/check/${subdomain}`
  );
  return response.data;
};

export const deletePortfolioWebsite = async (): Promise<void> => {
  await api.delete(`${API_BASE_URL}/`);
};

export const listChatConversations = async (
  limit = 50,
  offset = 0
): Promise<PortfolioChatConversationListResponse> => {
  const response = await api.get<PortfolioChatConversationListResponse>(
    `${API_BASE_URL}/chat/conversations`,
    { params: { limit, offset } }
  );
  return response.data;
};

export const getChatConversation = async (
  conversationId: string
): Promise<PortfolioChatConversationDetailResponse> => {
  const response = await api.get<PortfolioChatConversationDetailResponse>(
    `${API_BASE_URL}/chat/conversations/${conversationId}`
  );
  return response.data;
};

export const getPortfolioAnalytics = async (
  days = 30,
  site?: 'portfolio' | 'blog'
): Promise<PortfolioAnalyticsSummary> => {
  const params: Record<string, string | number> = { days };
  if (site) params.site = site;
  const response = await api.get<PortfolioAnalyticsSummary>('/portfolio/analytics', { params });
  return response.data;
};
