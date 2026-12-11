import { describe, expect, it } from 'vitest';
import type { PortfolioSection } from '../types/portfolio';
import { mergeEducationSection } from './transcriptMerge';

describe('mergeEducationSection', () => {
  it('merges transcript courses into matching school without overwriting populated fields', () => {
    const existing: PortfolioSection[] = [
      {
        id: 'sec-edu',
        title: 'Education',
        layout: 'timeline',
        order: 0,
        enabled: true,
        text: '',
        groups: [],
        entries: [
          {
            title: 'Bachelor of Science in Computer Science',
            subtitle: 'University of Texas at Austin',
            location: 'Austin, TX',
            period: '2020 - 2024',
            meta: 'GPA: 3.90',
            description: '',
            bullets: ['CS 312: Intro to Programming (A)'],
          },
        ],
      },
    ];

    const parsed: PortfolioSection = {
      id: 'parsed-edu',
      title: 'Education',
      layout: 'timeline',
      order: 0,
      enabled: true,
      text: '',
      groups: [],
      entries: [
        {
          title: 'Computer Science',
          subtitle: 'University of Texas at Austin',
          location: '',
          period: 'Aug 2020 - May 2024',
          meta: 'GPA: 3.88',
          description: '',
          bullets: [
            'cs 312: intro to programming (a)',
            'CS 429: Computer Organization (A)',
            'CS 439: Operating Systems (A-)',
          ],
        },
      ],
    };

    const result = mergeEducationSection(existing, parsed);
    expect(result.matchedCount).toBe(1);
    expect(result.addedCount).toBe(0);
    expect(result.addedCoursesCount).toBe(2);
    const eduEntry = result.sections[result.educationSectionIndex].entries[0];
    expect(eduEntry.meta).toBe('GPA: 3.90');
    expect(eduEntry.bullets).toEqual([
      'CS 312: Intro to Programming (A)',
      'CS 429: Computer Organization (A)',
      'CS 439: Operating Systems (A-)',
    ]);
  });

  it('appends a new Education section when none exists yet', () => {
    const parsed: PortfolioSection = {
      id: 'parsed-edu',
      title: 'Education',
      layout: 'timeline',
      order: 0,
      enabled: true,
      text: '',
      groups: [],
      entries: [
        {
          title: 'MS in Machine Learning',
          subtitle: 'State University',
          location: '',
          period: '2020 - 2022',
          meta: 'GPA: 4.00',
          description: '',
          bullets: ['ML 701: Deep Learning (A)', 'ML 701: Deep Learning (A)'],
        },
      ],
    };

    const result = mergeEducationSection([], parsed);
    expect(result.matchedCount).toBe(0);
    expect(result.addedCount).toBe(1);
    expect(result.addedCoursesCount).toBe(1);
    expect(result.sections).toHaveLength(1);
    expect(result.sections[0].entries[0].bullets).toEqual(['ML 701: Deep Learning (A)']);
  });
});
