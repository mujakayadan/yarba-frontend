import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ParsedProjectsDisplay from './ParsedProjectsDisplay';
import ParsedPublicationsDisplay from './ParsedPublicationsDisplay';

describe('parsed portfolio external link sanitization', () => {
  it('renders only safe links as anchors in ParsedProjectsDisplay', () => {
    render(
      <ParsedProjectsDisplay
        projects={[
          {
            name: 'Safe Project',
            date: '2026',
            link: 'https://github.com/example/safe',
            bullet_points: [],
          },
          {
            name: 'Unsafe Project',
            date: '2026',
            link: 'javascript:alert(1)',
            bullet_points: [],
          },
        ]}
      />
    );

    const safeLink = screen.getByRole('link', { name: 'https://github.com/example/safe' });
    expect(safeLink).toHaveAttribute('href', 'https://github.com/example/safe');
    expect(screen.queryByRole('link', { name: 'javascript:alert(1)' })).toBeNull();
    expect(screen.getByText(/javascript:alert\(1\)/)).toBeInTheDocument();
  });

  it('renders only safe links as anchors in ParsedPublicationsDisplay', () => {
    render(
      <ParsedPublicationsDisplay
        publications={[
          {
            name: 'Safe Paper',
            publisher: 'Journal',
            time: '2026',
            link: 'https://example.com/paper',
          },
          {
            name: 'Unsafe Paper',
            publisher: 'Journal',
            time: '2026',
            link: 'javascript:alert(2)',
          },
        ]}
      />
    );

    const safeLink = screen.getByRole('link', { name: 'https://example.com/paper' });
    expect(safeLink).toHaveAttribute('href', 'https://example.com/paper');
    expect(screen.queryByRole('link', { name: 'javascript:alert(2)' })).toBeNull();
    expect(screen.getByText(/javascript:alert\(2\)/)).toBeInTheDocument();
  });
});
