import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Portfolio } from '../types/models';

const basePortfolio: Portfolio = {
  _id: 'portfolio-1',
  user_id: 'user-1',
  profile_id: 'profile-1',
  career_summary: {
    job_titles: ['Backend Engineer'],
    years_of_experience: '5',
    default_summary: 'Original summary',
  },
  skills: [{ category: 'Backend', skills: ['Python'] }],
  work_experience: [],
  education: [],
  projects: [],
  certifications: [],
  awards: [],
  publications: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const mocks = vi.hoisted(() => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
  updateCareerSummary: vi.fn(),
  updateSkills: vi.fn(),
}));

vi.mock('../contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccess: mocks.showSuccess,
    showError: mocks.showError,
  }),
}));

vi.mock('./usePortfolio', () => ({
  useUserPortfolio: () => ({
    data: basePortfolio,
    isLoading: false,
    isError: false,
    error: null,
  }),
  usePortfolioMutations: () => ({
    updateCareerSummaryMutation: { mutateAsync: mocks.updateCareerSummary },
    updateSkillsMutation: { mutateAsync: mocks.updateSkills },
    updateWorkExperienceMutation: { mutateAsync: vi.fn() },
    updateEducationMutation: { mutateAsync: vi.fn() },
    updateProjectsMutation: { mutateAsync: vi.fn() },
    updateAwardsMutation: { mutateAsync: vi.fn() },
    updatePublicationsMutation: { mutateAsync: vi.fn() },
    updateCertificationsMutation: { mutateAsync: vi.fn() },
  }),
}));

import { usePortfolioEditForm } from './usePortfolioEditForm';

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MemoryRouter initialEntries={['/portfolio/edit']}>{children}</MemoryRouter>
);

describe('usePortfolioEditForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates skills immutably on add and delete without mutating previous state', () => {
    const { result } = renderHook(() => usePortfolioEditForm(), { wrapper });
    const initialCategory = result.current.skills[0];
    const initialSkillsRef = initialCategory.skills;

    act(() => {
      result.current.setNewSkill('TypeScript');
    });
    act(() => {
      result.current.handleAddSkill();
    });

    expect(initialSkillsRef).toEqual(['Python']);
    expect(result.current.skills[0]).not.toBe(initialCategory);
    expect(result.current.skills[0].skills).toEqual(['Python', 'TypeScript']);

    const beforeDeleteCategory = result.current.skills[0];
    const beforeDeleteSkillsRef = beforeDeleteCategory.skills;

    act(() => {
      result.current.handleDeleteSkill(0, 0);
    });

    expect(beforeDeleteSkillsRef).toEqual(['Python', 'TypeScript']);
    expect(result.current.skills[0]).not.toBe(beforeDeleteCategory);
    expect(result.current.skills[0].skills).toEqual(['TypeScript']);
  });

  it('preserves unsaved edits on other tabs when saving a single tab', async () => {
    const serverUpdated: Portfolio = {
      ...basePortfolio,
      career_summary: {
        job_titles: ['Backend Engineer'],
        years_of_experience: '6',
        default_summary: 'Updated summary from server',
      },
      skills: [{ category: 'Backend', skills: ['Python'] }],
    };
    mocks.updateCareerSummary.mockResolvedValue(serverUpdated);

    const { result } = renderHook(() => usePortfolioEditForm(), { wrapper });

    act(() => {
      result.current.setNewSkill('Go');
    });
    act(() => {
      result.current.handleAddSkill();
    });

    act(() => {
      result.current.setCareerSummary({
        ...result.current.careerSummary,
        default_summary: 'Updated summary',
      });
    });

    await act(async () => {
      await result.current.handleSave();
    });

    expect(mocks.updateCareerSummary).toHaveBeenCalledTimes(1);
    expect(result.current.careerSummary.default_summary).toBe('Updated summary from server');
    expect(result.current.skills[0].skills).toEqual(['Python', 'Go']);
  });

  it('reads initial tab index from ?tab= query parameter', () => {
    const tabWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <MemoryRouter initialEntries={['/portfolio/edit?tab=3']}>{children}</MemoryRouter>
    );
    const { result } = renderHook(() => usePortfolioEditForm(), { wrapper: tabWrapper });

    expect(result.current.tabValue).toBe(3);
    expect(result.current.renderedTab).toBe(3);
  });
});
