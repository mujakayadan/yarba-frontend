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
  sections: [
    {
      id: 'sec-summary',
      title: 'Career Summary',
      layout: 'summary',
      order: 0,
      enabled: true,
      text: 'Experienced educator',
      groups: [],
      entries: [],
    },
    {
      id: 'sec-skills',
      title: 'Skills',
      layout: 'grouped_tags',
      order: 1,
      enabled: true,
      text: '',
      groups: [{ label: 'Computer', tags: ['MS Office'] }],
      entries: [],
    },
  ],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('PortfolioCompletenessCard', () => {
  it('computes 25% per completed dynamic portfolio dimension', () => {
    const partial = computePortfolioCompleteness(basePortfolio);
    expect(partial.percentage).toBe(50);
    expect(partial.isComplete).toBe(false);

    const full = computePortfolioCompleteness({
      ...basePortfolio,
      sections: [
        ...basePortfolio.sections,
        {
          id: 'sec-exp',
          title: 'Teaching Experience',
          layout: 'timeline',
          order: 2,
          enabled: true,
          text: '',
          groups: [],
          entries: [
            {
              title: 'Lead Teacher',
              subtitle: 'Oak Elementary',
              location: 'Austin, TX',
              period: '2022 - Present',
              meta: '',
              description: '',
              bullets: ['Designed curriculum'],
            },
          ],
        },
      ],
    });
    expect(full.percentage).toBe(100);
    expect(full.isComplete).toBe(true);
  });

  it('renders percentage and navigates to /portfolio/edit for missing sections', () => {
    const onNavigate = vi.fn();
    render(<PortfolioCompletenessCard portfolio={basePortfolio} onNavigate={onNavigate} />);

    expect(screen.getByText('50%')).toBeInTheDocument();
    const addButtons = screen.getAllByRole('button', { name: 'Add' });
    expect(addButtons.length).toBe(2);

    fireEvent.click(addButtons[0]);
    expect(onNavigate).toHaveBeenCalledWith('/portfolio/edit');
  });
});
