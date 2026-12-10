import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Portfolio } from '../../types/models';
import {
  computePortfolioCompleteness,
  PortfolioCompletenessCard,
} from './PortfolioCompletenessCard';

const basePortfolio: Portfolio = {
  _id: 'portfolio-1',
  user_id: 'user-1',
  profile_id: 'profile-1',
  career_summary: {
    job_titles: ['Engineer'],
    years_of_experience: '5',
    default_summary: 'Experienced engineer',
  },
  skills: [{ category: 'Languages', skills: ['TypeScript'] }],
  work_experience: [],
  education: [],
  projects: [],
  certifications: [],
  awards: [],
  publications: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('PortfolioCompletenessCard', () => {
  it('computes 20% per completed section', () => {
    const partial = computePortfolioCompleteness(basePortfolio);
    expect(partial.percentage).toBe(40);
    expect(partial.isComplete).toBe(false);

    const full = computePortfolioCompleteness({
      ...basePortfolio,
      work_experience: [
        {
          job_title: 'Engineer',
          company: 'Acme',
          time: '2022 - Present',
          current: true,
          responsibilities: ['Built APIs'],
        },
      ],
      education: [
        {
          institution: 'State U',
          degree: 'BS',
          field_of_study: 'CS',
          start_date: '2018-09',
          current: false,
        },
      ],
      projects: [
        {
          name: 'Yarba',
          description: 'Resume builder',
          current: false,
          technologies: ['React'],
          achievements: ['Launched v1'],
        },
      ],
    });
    expect(full.percentage).toBe(100);
    expect(full.isComplete).toBe(true);
  });

  it('renders weighted percentage and deep-links missing sections to /portfolio/edit?tab=N', () => {
    const onNavigate = vi.fn();
    render(<PortfolioCompletenessCard portfolio={basePortfolio} onNavigate={onNavigate} />);

    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Summary' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Skills' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add Work Experience' }));
    expect(onNavigate).toHaveBeenCalledWith('/portfolio/edit?tab=2');

    fireEvent.click(screen.getByRole('button', { name: 'Add Education' }));
    expect(onNavigate).toHaveBeenCalledWith('/portfolio/edit?tab=3');

    fireEvent.click(screen.getByRole('button', { name: 'Add Projects' }));
    expect(onNavigate).toHaveBeenCalledWith('/portfolio/edit?tab=4');
  });
});
