import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PortfolioSection } from '../../types/portfolio';
import { SectionsView } from './SectionsView';

const sampleSections: PortfolioSection[] = [
  {
    id: 'sec-1',
    title: 'Core Competencies',
    layout: 'grouped_tags',
    order: 0,
    enabled: true,
    text: '',
    groups: [
      { label: 'Computer', tags: ['MS Office', 'Google Classroom'] },
      { label: 'Languages', tags: ['English', 'Turkish'] },
    ],
    entries: [],
  },
  {
    id: 'sec-2',
    title: 'Teaching Experience',
    layout: 'timeline',
    order: 1,
    enabled: true,
    text: '',
    groups: [],
    entries: [
      {
        title: 'Bilingual Educator',
        subtitle: 'Oak Elementary',
        location: 'Austin, TX',
        period: '2021 - Present',
        meta: '',
        description: '',
        bullets: ['Led literacy workshops'],
      },
    ],
  },
  {
    id: 'sec-hidden',
    title: 'Private Notes',
    layout: 'summary',
    order: 2,
    enabled: false,
    text: 'Hidden text',
    groups: [],
    entries: [],
  },
];

describe('SectionsView', () => {
  it('renders custom domain section headings and hides disabled sections by default', () => {
    render(<SectionsView sections={sampleSections} />);

    expect(screen.getByText('Core Competencies')).toBeInTheDocument();
    expect(screen.getByText('MS Office')).toBeInTheDocument();
    expect(screen.getByText('Teaching Experience')).toBeInTheDocument();
    expect(screen.getByText('Led literacy workshops')).toBeInTheDocument();
    expect(screen.queryByText('Private Notes')).not.toBeInTheDocument();
  });
});
