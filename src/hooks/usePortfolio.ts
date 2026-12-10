import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { portfolioKeys } from '../lib/queryKeys';
import { queryClient } from '../providers/QueryProvider';
import {
  getPortfolioById,
  getUserPortfolio,
  updateAwards,
  updateCareerSummary,
  updateCertifications,
  updateEducation,
  updateProjects,
  updatePublications,
  updateSkills,
  updateWorkExperience,
} from '../services/portfolioService';
import type { Portfolio } from '../types/models';

const PORTFOLIO_STALE_TIME = 2 * 60 * 1000;

const invalidatePortfolio = (portfolioId: string) => {
  queryClient.invalidateQueries({ queryKey: portfolioKeys.detail(portfolioId) });
  queryClient.invalidateQueries({ queryKey: portfolioKeys.user() });
};

export const useUserPortfolio = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: portfolioKeys.user(),
    queryFn: async () => {
      const data = await getUserPortfolio();
      if (data._id) {
        queryClient.setQueryData(portfolioKeys.detail(data._id), data);
      }
      return data;
    },
    enabled: !!user,
    staleTime: PORTFOLIO_STALE_TIME,
  });
};

export const usePortfolioById = (id: string | undefined) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: portfolioKeys.detail(id ?? ''),
    queryFn: () => {
      if (!id) throw new Error('Portfolio ID is required');
      return getPortfolioById(id);
    },
    enabled: !!user && !!id,
    staleTime: PORTFOLIO_STALE_TIME,
  });
};

const useSectionMutation = <TData>(
  portfolioId: string | undefined,
  updater: (id: string, data: TData) => Promise<Portfolio>
) =>
  useMutation({
    mutationFn: (data: TData) => {
      if (!portfolioId) throw new Error('Portfolio ID is required');
      return updater(portfolioId, data);
    },
    onSuccess: () => portfolioId && invalidatePortfolio(portfolioId),
  });

export const usePortfolioMutations = (portfolioId: string | undefined) => ({
  updateCareerSummaryMutation: useSectionMutation(portfolioId, updateCareerSummary),
  updateSkillsMutation: useSectionMutation(portfolioId, updateSkills),
  updateWorkExperienceMutation: useSectionMutation(portfolioId, updateWorkExperience),
  updateEducationMutation: useSectionMutation(portfolioId, updateEducation),
  updateProjectsMutation: useSectionMutation(portfolioId, updateProjects),
  updateAwardsMutation: useSectionMutation(portfolioId, updateAwards),
  updatePublicationsMutation: useSectionMutation(portfolioId, updatePublications),
  updateCertificationsMutation: useSectionMutation(portfolioId, updateCertifications),
});
