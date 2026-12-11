import { beforeEach, describe, expect, it } from 'vitest';
import type { ParsedPortfolioData } from '../types/portfolio';
import {
  clearParsedPortfolioDraft,
  MAX_ONBOARDING_DRAFT_BYTES,
  PARSED_PORTFOLIO_DRAFT_KEY,
  readParsedPortfolioDraft,
  resetOnboardingDraftForTests,
  storeParsedPortfolioDraft,
} from './onboardingDraft';

const draft = {
  sections: [
    {
      id: 'sec-1',
      title: 'Summary',
      layout: 'summary',
      order: 0,
      enabled: true,
      text: 'Experienced Engineer building scalable systems',
      groups: [],
      entries: [],
    },
  ],
} satisfies ParsedPortfolioData;

describe('onboardingDraft', () => {
  beforeEach(() => {
    resetOnboardingDraftForTests();
    localStorage.clear();
  });

  it('persists a small parsed portfolio for the review step', () => {
    storeParsedPortfolioDraft(draft);
    expect(localStorage.getItem(PARSED_PORTFOLIO_DRAFT_KEY)).toContain('Engineer');
    expect(readParsedPortfolioDraft()?.sections[0]?.title).toBe('Summary');

    clearParsedPortfolioDraft();
    expect(localStorage.getItem(PARSED_PORTFOLIO_DRAFT_KEY)).toBeNull();
    expect(readParsedPortfolioDraft()).toBeNull();
  });

  it('keeps oversized drafts in memory only', () => {
    const oversized: ParsedPortfolioData = {
      sections: [
        {
          ...draft.sections[0],
          text: 'x'.repeat(MAX_ONBOARDING_DRAFT_BYTES),
        },
      ],
    };

    storeParsedPortfolioDraft(oversized);
    expect(localStorage.getItem(PARSED_PORTFOLIO_DRAFT_KEY)).toBeNull();
    expect(readParsedPortfolioDraft()?.sections[0]?.title).toBe('Summary');
  });
});
