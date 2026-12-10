import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { type ResumeListParams, resumeKeys } from '../lib/queryKeys';
import { getResumeById, getResumes, getResumesForSelection } from '../services/resumeService';

export const useResumes = (params: ResumeListParams = {}) => {
  const { user } = useAuth();
  const { skip = 0, limit = 10, search_term, template_id, sort_by = 'updated_desc' } = params;

  return useQuery({
    queryKey: resumeKeys.list(params),
    queryFn: () => getResumes(skip, limit, search_term, template_id, sort_by),
    enabled: !!user,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
};

export const useResume = (id: string | undefined) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: resumeKeys.detail(id ?? ''),
    queryFn: () => {
      if (!id) throw new Error('Resume ID is required');
      return getResumeById(id);
    },
    enabled: !!user && !!id,
    staleTime: 2 * 60 * 1000,
  });
};

export const useResumesForSelection = (sortBy = 'updated_desc') => {
  const { user } = useAuth();

  return useQuery({
    queryKey: resumeKeys.selection(sortBy),
    queryFn: () => getResumesForSelection(sortBy),
    enabled: !!user,
    staleTime: 60 * 1000,
  });
};
