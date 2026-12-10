import type { Education as ParsedEducation } from '../types/portfolio';
import type { EducationFormItem } from '../types/portfolioEdit';

const normalizeText = (value?: string): string =>
  (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const dedupeCourses = (
  existing: string[],
  incoming: string[]
): { merged: string[]; added: number } => {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of existing) {
    const cleaned = item.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  let added = 0;
  for (const item of incoming) {
    const cleaned = item.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    added += 1;
  }

  return { merged: result, added };
};

export const toEducationFormItem = (edu: ParsedEducation): EducationFormItem => ({
  degree_type: edu.degree_type ?? '',
  degree: edu.degree ?? '',
  university_name: edu.university_name ?? '',
  time: edu.time ?? '',
  location: edu.location ?? '',
  GPA: edu.GPA ?? '',
  transcript: dedupeCourses([], edu.transcript ?? []).merged,
});

const findMatchingEducationIndex = (
  items: EducationFormItem[],
  candidate: EducationFormItem
): number => {
  const candidateSchool = normalizeText(candidate.university_name);
  const candidateDegree = normalizeText(candidate.degree);
  if (!candidateSchool) {
    return -1;
  }

  const schoolMatches = items
    .map((item, idx) => ({ item, idx, school: normalizeText(item.university_name) }))
    .filter(
      ({ school }) =>
        school.length > 0 &&
        (school === candidateSchool ||
          school.includes(candidateSchool) ||
          candidateSchool.includes(school))
    );

  if (schoolMatches.length === 0) {
    return -1;
  }
  if (schoolMatches.length === 1) {
    const single = schoolMatches[0];
    const existingDegree = normalizeText(single.item.degree);
    // Avoid merging e.g. BS and MS at the same school when both degrees are explicitly distinct.
    if (
      existingDegree &&
      candidateDegree &&
      existingDegree !== candidateDegree &&
      !existingDegree.includes(candidateDegree) &&
      !candidateDegree.includes(existingDegree)
    ) {
      return -1;
    }
    return single.idx;
  }

  if (candidateDegree) {
    const degreeMatch = schoolMatches.find(({ item }) => {
      const deg = normalizeText(item.degree);
      return (
        deg === candidateDegree || deg.includes(candidateDegree) || candidateDegree.includes(deg)
      );
    });
    if (degreeMatch) {
      return degreeMatch.idx;
    }
  }

  return -1;
};

export interface TranscriptMergeResult {
  merged: EducationFormItem[];
  matchedCount: number;
  addedCount: number;
  addedCoursesCount: number;
}

export const mergeEducationFromTranscript = (
  existing: EducationFormItem[],
  parsed: ParsedEducation[]
): TranscriptMergeResult => {
  const merged = existing.map((item) => ({
    ...item,
    transcript: [...item.transcript],
  }));

  let matchedCount = 0;
  let addedCount = 0;
  let addedCoursesCount = 0;

  for (const rawEntry of parsed) {
    const incoming = toEducationFormItem(rawEntry);
    const matchIdx = findMatchingEducationIndex(merged, incoming);

    if (matchIdx >= 0) {
      const target = merged[matchIdx];
      const { merged: mergedCourses, added } = dedupeCourses(
        target.transcript,
        incoming.transcript
      );
      merged[matchIdx] = {
        ...target,
        degree_type: target.degree_type || incoming.degree_type,
        degree: target.degree || incoming.degree,
        university_name: target.university_name || incoming.university_name,
        time: target.time || incoming.time,
        location: target.location || incoming.location,
        GPA: target.GPA || incoming.GPA,
        transcript: mergedCourses,
      };
      matchedCount += 1;
      addedCoursesCount += added;
    } else {
      merged.push(incoming);
      addedCount += 1;
      addedCoursesCount += incoming.transcript.length;
    }
  }

  return { merged, matchedCount, addedCount, addedCoursesCount };
};
