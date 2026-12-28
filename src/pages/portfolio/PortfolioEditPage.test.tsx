import { describe, expect, it } from 'vitest';
import type { GitHubImportCandidate } from '../../services/portfolioService';
import type { PortfolioSection } from '../../types/portfolio';
import { applyPolishedEntryBullets, mergeGitHubCandidatesIntoSections } from './PortfolioEditPage';

const makeCandidate = (overrides: Partial<GitHubImportCandidate>): GitHubImportCandidate => ({
  source_key: 'github:octocat/new-repo',
  title: 'New Repo',
  subtitle: 'Open source tool',
  period: '2026',
  url: 'https://github.com/octocat/new-repo',
  meta: 'TypeScript',
  description: 'A tool',
  bullets: ['Built a TypeScript CLI that formats 50+ schemas in under 200ms.'],
  already_exists: false,
  bullet_audit: {
    entry_index: 0,
    title: 'New Repo',
    subtitle: 'Open source tool',
    source_key: 'github:octocat/new-repo',
    bullet_count: 1,
    score: 90,
    issues: [],
    bullets: [],
  },
  ...overrides,
});

describe('PortfolioEditPage helpers', () => {
  it('applyPolishedEntryBullets updates only the targeted section entry bullets', () => {
    const sections: PortfolioSection[] = [
      {
        id: 'sec-1',
        title: 'Projects',
        layout: 'bullets',
        order: 0,
        enabled: true,
        text: '',
        groups: [],
        entries: [
          {
            title: 'Alpha',
            subtitle: '',
            location: '',
            period: '2025',
            url: null,
            source_key: null,
            meta: '',
            description: '',
            bullets: ['Old bullet'],
          },
          {
            title: 'Beta',
            subtitle: '',
            location: '',
            period: '2025',
            url: null,
            source_key: null,
            meta: '',
            description: '',
            bullets: ['Keep me'],
          },
        ],
      },
    ];

    const updated = applyPolishedEntryBullets(sections, 'sec-1', 0, [
      'Engineered Alpha with deterministic validation.',
    ]);

    expect(updated[0].entries[0].bullets).toEqual([
      'Engineered Alpha with deterministic validation.',
    ]);
    expect(updated[0].entries[1].bullets).toEqual(['Keep me']);
  });

  it('mergeGitHubCandidatesIntoSections creates Projects section when missing', () => {
    const result = mergeGitHubCandidatesIntoSections([], [makeCandidate({})]);

    expect(result.createdCount).toBe(1);
    expect(result.updatedCount).toBe(0);
    expect(result.sections).toHaveLength(1);
    expect(result.sections[0].title).toBe('Projects');
    expect(result.sections[0].layout).toBe('bullets');
    expect(result.sections[0].entries[0].source_key).toBe('github:octocat/new-repo');
  });

  it('mergeGitHubCandidatesIntoSections upserts existing projects idempotently by source_key or url', () => {
    const existing: PortfolioSection[] = [
      {
        id: 'sec-proj',
        title: 'Projects',
        layout: 'bullets',
        order: 0,
        enabled: true,
        text: '',
        groups: [],
        entries: [
          {
            title: 'Existing Repo',
            subtitle: 'Old subtitle',
            location: 'Remote',
            period: '2024',
            url: 'https://github.com/octocat/existing/',
            source_key: 'github:octocat/existing',
            meta: '',
            description: '',
            bullets: ['Old bullet'],
          },
        ],
      },
    ];

    const result = mergeGitHubCandidatesIntoSections(existing, [
      makeCandidate({
        source_key: 'github:octocat/existing',
        title: 'Existing Repo',
        subtitle: 'Updated subtitle',
        url: 'https://github.com/octocat/existing',
        bullets: ['Redesigned Existing Repo to cut build latency by 40%.'],
        already_exists: true,
      }),
      makeCandidate({
        source_key: 'github:octocat/brand-new',
        title: 'Brand New',
        url: 'https://github.com/octocat/brand-new',
      }),
    ]);

    expect(result.updatedCount).toBe(1);
    expect(result.createdCount).toBe(1);
    expect(result.sections[0].entries).toHaveLength(2);
    expect(result.sections[0].entries[0].subtitle).toBe('Updated subtitle');
    expect(result.sections[0].entries[0].location).toBe('Remote');
    expect(result.sections[0].entries[0].bullets).toEqual([
      'Redesigned Existing Repo to cut build latency by 40%.',
    ]);
    expect(result.sections[0].entries[1].title).toBe('Brand New');
  });

  it('prioritizes source_key and never overwrites a same-title entry with a different source_key', () => {
    const existing: PortfolioSection[] = [
      {
        id: 'sec-proj',
        title: 'Projects',
        layout: 'bullets',
        order: 0,
        enabled: true,
        text: '',
        groups: [],
        entries: [
          {
            title: 'api',
            subtitle: 'Org A',
            location: '',
            period: '2025',
            url: 'https://github.com/org-a/api',
            source_key: 'github:org-a/api',
            meta: '',
            description: '',
            bullets: ['Org A bullet.'],
          },
          {
            title: 'api',
            subtitle: 'Org B',
            location: '',
            period: '2025',
            url: 'https://github.com/org-b/api',
            source_key: 'github:org-b/api',
            meta: '',
            description: '',
            bullets: ['Org B old bullet.'],
          },
        ],
      },
    ];

    const result = mergeGitHubCandidatesIntoSections(existing, [
      makeCandidate({
        source_key: 'github:org-b/api',
        title: 'api',
        subtitle: 'Org B updated',
        url: 'https://github.com/org-b/api',
        bullets: ['Org B updated bullet.'],
        already_exists: true,
      }),
      makeCandidate({
        source_key: 'github:org-c/api',
        title: 'api',
        subtitle: 'Org C',
        url: 'https://github.com/org-c/api',
        bullets: ['Org C bullet.'],
        already_exists: false,
      }),
    ]);

    expect(result.updatedCount).toBe(1);
    expect(result.createdCount).toBe(1);
    expect(result.sections[0].entries).toHaveLength(3);
    expect(result.sections[0].entries[0].bullets).toEqual(['Org A bullet.']);
    expect(result.sections[0].entries[1].bullets).toEqual(['Org B updated bullet.']);
    expect(result.sections[0].entries[2].source_key).toBe('github:org-c/api');
  });
});
