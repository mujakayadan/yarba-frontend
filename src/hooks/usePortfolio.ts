import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { portfolioKeys } from '../lib/queryKeys';
import { queryClient } from '../providers/QueryProvider';
import {
  getPortfolioById,
  getUserPortfolio,
  updatePortfolioSections,
} from '../services/portfolioService';
import type { PortfolioSection } from '../types/portfolio';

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

export const useUpdatePortfolioSections = (portfolioId: string | undefined) =>
  useMutation({
    mutationFn: (sections: PortfolioSection[]) => {
      if (!portfolioId) throw new Error('Portfolio ID is required');
      return updatePortfolioSections(portfolioId, sections);
    },
    onSuccess: () => portfolioId && invalidatePortfolio(portfolioId),
  });
