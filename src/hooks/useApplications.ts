import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { type ApplicationListParams, agentTokenKeys, applicationKeys } from '../lib/queryKeys';
import { createAgentToken, listAgentTokens, revokeAgentToken } from '../services/agentTokenService';
import {
  createApplication,
  listApplications,
  updateApplication,
} from '../services/applicationService';
import type {
  AgentTokenCreateRequest,
  ApplicationCreateRequest,
  ApplicationUpdateRequest,
} from '../types/application';

export const useApplications = (params: ApplicationListParams = {}) => {
  const { user } = useAuth();
  const { skip = 0, limit = 20, status } = params;

  return useQuery({
    queryKey: applicationKeys.list(params),
    queryFn: () => listApplications({ skip, limit, status }),
    enabled: !!user,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
};

export const useApplicationMutations = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (payload: ApplicationCreateRequest) => createApplication(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ApplicationUpdateRequest }) =>
      updateApplication(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(applicationKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all });
    },
  });

  return { createMutation, updateMutation };
};

export const useAgentTokens = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: agentTokenKeys.list(),
    queryFn: listAgentTokens,
    enabled: !!user,
  });
};

export const useAgentTokenMutations = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (payload: AgentTokenCreateRequest) => createAgentToken(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentTokenKeys.all });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (tokenId: string) => revokeAgentToken(tokenId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentTokenKeys.all });
    },
  });

  return { createMutation, revokeMutation };
};
