import type {
  AgentTokenCreated,
  AgentTokenCreateRequest,
  AgentTokenInfo,
} from '../types/application';
import api from './api';

export const listAgentTokens = async (): Promise<AgentTokenInfo[]> => {
  const response = await api.get('/auth/agent-tokens');
  return response.data;
};

export const createAgentToken = async (
  payload: AgentTokenCreateRequest
): Promise<AgentTokenCreated> => {
  const response = await api.post('/auth/agent-tokens', payload);
  return response.data;
};

export const revokeAgentToken = async (tokenId: string): Promise<void> => {
  await api.delete(`/auth/agent-tokens/${tokenId}`);
};
