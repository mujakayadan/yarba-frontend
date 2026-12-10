import { describe, expect, it } from 'vitest';
import type { EducationFormItem } from '../types/portfolioEdit';
import { mergeEducationFromTranscript } from './transcriptMerge';

describe('mergeEducationFromTranscript', () => {
  it('merges transcript courses into matching school without overwriting populated fields', () => {
    const existing: EducationFormItem[] = [
      {
        degree_type: 'Bachelor of Science',
        degree: 'Computer Science',
        university_name: 'University of Texas at Austin',
        time: '2020 - 2024',
        location: 'Austin, TX',
        GPA: '3.90',
        transcript: ['CS 312: Intro to Programming (A)'],
      },
    ];

    const result = mergeEducationFromTranscript(existing, [
      {
        degree_type: 'BS',
        degree: 'Computer Science',
        university_name: 'University of Texas at Austin',
        time: 'Aug 2020 - May 2024',
        location: '',
        GPA: '3.88',
        transcript: [
          'cs 312: intro to programming (a)',
          'CS 429: Computer Organization (A)',
          'CS 439: Operating Systems (A-)',
        ],
      },
    ]);

    expect(result.matchedCount).toBe(1);
    expect(result.addedCount).toBe(0);
    expect(result.addedCoursesCount).toBe(2);
    expect(result.merged[0].GPA).toBe('3.90');
    expect(result.merged[0].transcript).toEqual([
      'CS 312: Intro to Programming (A)',
      'CS 429: Computer Organization (A)',
      'CS 439: Operating Systems (A-)',
    ]);
  });

  it('appends a distinct degree at the same or different institution', () => {
    const existing: EducationFormItem[] = [
      {
        degree_type: 'BS',
        degree: 'Computer Science',
        university_name: 'State University',
        time: '2016 - 2020',
        location: '',
        GPA: '',
        transcript: [],
      },
    ];

    const result = mergeEducationFromTranscript(existing, [
      {
        degree_type: 'MS',
        degree: 'Machine Learning',
        university_name: 'State University',
        time: '2020 - 2022',
        GPA: '4.00',
        transcript: ['ML 701: Deep Learning (A)', 'ML 701: Deep Learning (A)'],
      },
    ]);

    expect(result.matchedCount).toBe(0);
    expect(result.addedCount).toBe(1);
    expect(result.addedCoursesCount).toBe(1);
    expect(result.merged).toHaveLength(2);
    expect(result.merged[1].transcript).toEqual(['ML 701: Deep Learning (A)']);
  });
});
