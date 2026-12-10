import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { websiteKeys } from '../lib/queryKeys';
import { getPortfolioWebsite } from '../services/websiteService';

export const usePortfolioWebsite = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: websiteKeys.portfolio(),
    queryFn: getPortfolioWebsite,
    enabled: !!user,
    staleTime: 0,
    refetchInterval: (query) => {
      const status = query.state.data?.deployment_status.status;
      if (status === 'building') {
        return 3000;
      }
      if (status === 'pending') {
        return 5000;
      }
      return false;
    },
  });
};
