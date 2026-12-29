import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  PolishBulletsResponse,
  PortfolioBulletAuditResponse,
} from '../../services/portfolioService';
import type { PortfolioSection } from '../../types/portfolio';
import { BulletAuditDialog } from './BulletAuditDialog';

const mockAuditPortfolioBullets = vi.fn();
const mockPolishPortfolioBullets = vi.fn();

vi.mock('../../services/portfolioService', () => ({
  auditPortfolioBullets: (...args: unknown[]) => mockAuditPortfolioBullets(...args),
  polishPortfolioBullets: (...args: unknown[]) => mockPolishPortfolioBullets(...args),
}));

const sampleSections: PortfolioSection[] = [
  {
    id: 'sec-projects',
    title: 'Projects',
    layout: 'bullets',
    order: 0,
    enabled: true,
    text: '',
    groups: [],
    entries: [
      {
        title: 'YARBA Resume Builder',
        subtitle: 'Full-stack AI app',
        location: '',
        period: '2025 – Present',
        url: 'https://github.com/octocat/yarba',
        source_key: 'github:octocat/yarba',
        meta: 'TypeScript, FastAPI',
        description: '',
        bullets: ['Worked on a seamless AI resume builder for optimal performance.'],
      },
    ],
  },
];

const flaggedAuditReport: PortfolioBulletAuditResponse = {
  overall_score: 62,
  total_bullets: 1,
  total_issues: 3,
  issue_counts: {
    weak_verb: 1,
    fluff: 1,
    low_specificity: 1,
  },
  sections: [
    {
      section_id: 'sec-projects',
      title: 'Projects',
      layout: 'bullets',
      entry_count: 1,
      bullet_count: 1,
      score: 62,
      entries: [
        {
          entry_index: 0,
          title: 'YARBA Resume Builder',
          subtitle: 'Full-stack AI app',
          source_key: 'github:octocat/yarba',
          bullet_count: 1,
          score: 62,
          issues: [],
          bullets: [
            {
              index: 0,
              text: 'Worked on a seamless AI resume builder for optimal performance.',
              word_count: 10,
              score: 62,
              issues: [
                {
                  kind: 'weak_verb',
                  severity: 'warning',
                  message: 'Starts with weak opener "Worked on".',
                  match: 'Worked on',
                },
                {
                  kind: 'fluff',
                  severity: 'warning',
                  message: 'Contains vague fluff phrase "seamless".',
                  match: 'seamless',
                },
                {
                  kind: 'low_specificity',
                  severity: 'info',
                  message: 'Add a concrete metric or tool.',
                  match: null,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const polishResponse: PolishBulletsResponse = {
  original_bullets: ['Worked on a seamless AI resume builder for optimal performance.'],
  polished_bullets: [
    'Architected a TypeScript and FastAPI resume builder that tailors Typst PDFs for job applications.',
  ],
  before_score: 62,
  after_score: 91,
  before_audit: flaggedAuditReport.sections[0].entries[0],
  after_audit: {
    ...flaggedAuditReport.sections[0].entries[0],
    score: 91,
    bullets: [
      {
        index: 0,
        text: 'Architected a TypeScript and FastAPI resume builder that tailors Typst PDFs for job applications.',
        word_count: 15,
        score: 91,
        issues: [],
      },
    ],
  },
};

describe('BulletAuditDialog', () => {
  let focusAnchor: HTMLButtonElement | null = null;

  beforeEach(() => {
    mockAuditPortfolioBullets.mockReset();
    mockPolishPortfolioBullets.mockReset();
    focusAnchor = document.createElement('button');
    document.body.appendChild(focusAnchor);
    focusAnchor.focus();
  });

  afterEach(() => {
    focusAnchor?.remove();
    focusAnchor = null;
  });

  it('audits bullets, polishes a flagged entry, and applies polished bullets to the editor', async () => {
    mockAuditPortfolioBullets.mockResolvedValue(flaggedAuditReport);
    mockPolishPortfolioBullets.mockResolvedValue(polishResponse);
    const onApplyPolishedBullets = vi.fn();

    render(
      <BulletAuditDialog
        open
        onClose={vi.fn()}
        sections={sampleSections}
        onApplyPolishedBullets={onApplyPolishedBullets}
      />
    );

    expect(await screen.findByText('62')).toBeTruthy();
    expect(screen.getByText('Weak verb: 1')).toBeTruthy();
    expect(screen.getByText('Fluff: 1')).toBeTruthy();
    expect(screen.getByText('No metric: 1')).toBeTruthy();
    expect(screen.getByText('YARBA Resume Builder')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /polish with rubric/i }));

    await waitFor(() => {
      expect(mockPolishPortfolioBullets).toHaveBeenCalledWith({
        entry_title: 'YARBA Resume Builder',
        bullets: ['Worked on a seamless AI resume builder for optimal performance.'],
        context: 'Full-stack AI app · TypeScript, FastAPI',
      });
    });

    expect(await screen.findByText('62 → 91 (+29)')).toBeTruthy();
    expect(
      screen.getByText(
        /Architected a TypeScript and FastAPI resume builder that tailors Typst PDFs/i
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /apply to editor/i }));

    expect(onApplyPolishedBullets).toHaveBeenCalledWith('sec-projects', 0, [
      'Architected a TypeScript and FastAPI resume builder that tailors Typst PDFs for job applications.',
    ]);
    expect(screen.getByText('Applied to editor')).toBeTruthy();
  });

  it('shows passing state when no bullets are flagged', async () => {
    mockAuditPortfolioBullets.mockResolvedValue({
      overall_score: 96,
      total_bullets: 3,
      total_issues: 0,
      issue_counts: {},
      sections: [],
    } satisfies PortfolioBulletAuditResponse);

    render(
      <BulletAuditDialog
        open
        onClose={vi.fn()}
        sections={sampleSections}
        onApplyPolishedBullets={vi.fn()}
      />
    );

    expect(await screen.findByText(/all bullets pass the rubric/i)).toBeTruthy();
    expect(screen.getByText('96')).toBeTruthy();
  });
});
