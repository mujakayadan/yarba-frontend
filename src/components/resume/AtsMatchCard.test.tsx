import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AtsMatchCard } from './AtsMatchCard';

describe('AtsMatchCard', () => {
  const analysis = {
    score: 82,
    matched_keywords: ['TypeScript', 'React'],
    missing_skills: ['Kubernetes', 'GraphQL'],
    tailoring_notes: ['Highlighted distributed caching work', 'Aligned title to Senior Engineer'],
  };

  it('renders score, matched keywords, missing skills, and tailoring notes', () => {
    render(<AtsMatchCard matchAnalysis={analysis} />);

    expect(screen.getByText('ATS Match Analysis')).toBeInTheDocument();
    expect(screen.getByText('82% Match')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'ATS match score' })).toHaveAttribute(
      'aria-valuenow',
      '82'
    );
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('Kubernetes')).toBeInTheDocument();
    expect(screen.getByText('GraphQL')).toBeInTheDocument();
    expect(screen.getByText('Highlighted distributed caching work')).toBeInTheDocument();
    expect(screen.getByText('Aligned title to Senior Engineer')).toBeInTheDocument();
  });

  it('collapses and expands details via the toggle button', async () => {
    render(<AtsMatchCard matchAnalysis={analysis} />);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse ATS match analysis' }));

    await waitFor(() => {
      expect(screen.queryByText('TypeScript')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Expand ATS match analysis' }));
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
  });
});
