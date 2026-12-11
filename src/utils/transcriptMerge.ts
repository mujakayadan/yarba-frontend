import {
  createEmptyEntry,
  createSectionId,
  normalizeClientSections,
  type PortfolioSection,
  type SectionEntry,
} from '../types/portfolio';

const normalizeText = (value?: string): string =>
  (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const dedupeStrings = (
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

const findMatchingEntryIndex = (entries: SectionEntry[], candidate: SectionEntry): number => {
  const candidateSchool = normalizeText(candidate.subtitle);
  const candidateDegree = normalizeText(candidate.title);
  if (!candidateSchool) {
    return -1;
  }

  const schoolMatches = entries
    .map((entry, idx) => ({ entry, idx, school: normalizeText(entry.subtitle) }))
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
    const existingDegree = normalizeText(single.entry.title);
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
    const degreeMatch = schoolMatches.find(({ entry }) => {
      const deg = normalizeText(entry.title);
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
  sections: PortfolioSection[];
  educationSectionIndex: number;
  matchedCount: number;
  addedCount: number;
  addedCoursesCount: number;
}

export const mergeEducationSection = (
  existingSections: PortfolioSection[],
  parsedSection: PortfolioSection
): TranscriptMergeResult => {
  const sections = normalizeClientSections(existingSections).map((section) => ({
    ...section,
    groups: section.groups.map((g) => ({ ...g, tags: [...g.tags] })),
    entries: section.entries.map((e) => ({ ...e, bullets: [...e.bullets] })),
  }));

  const existingEduIndex = sections.findIndex(
    (section) =>
      section.layout === 'timeline' &&
      (section.title.toLowerCase().includes('education') ||
        section.title.toLowerCase().includes('academic'))
  );

  const targetEntries = existingEduIndex >= 0 ? [...sections[existingEduIndex].entries] : [];

  let matchedCount = 0;
  let addedCount = 0;
  let addedCoursesCount = 0;

  for (const rawEntry of parsedSection.entries ?? []) {
    const incoming: SectionEntry = {
      ...createEmptyEntry(),
      ...rawEntry,
      bullets: dedupeStrings([], rawEntry.bullets ?? []).merged,
    };
    const matchIdx = findMatchingEntryIndex(targetEntries, incoming);

    if (matchIdx >= 0) {
      const target = targetEntries[matchIdx];
      const { merged: mergedBullets, added } = dedupeStrings(target.bullets, incoming.bullets);
      targetEntries[matchIdx] = {
        ...target,
        title: target.title || incoming.title,
        subtitle: target.subtitle || incoming.subtitle,
        location: target.location || incoming.location,
        period: target.period || incoming.period,
        meta: target.meta || incoming.meta,
        description: target.description || incoming.description,
        bullets: mergedBullets,
      };
      matchedCount += 1;
      addedCoursesCount += added;
    } else {
      targetEntries.push(incoming);
      addedCount += 1;
      addedCoursesCount += incoming.bullets.length;
    }
  }

  let educationSectionIndex = existingEduIndex;
  if (existingEduIndex >= 0) {
    sections[existingEduIndex] = {
      ...sections[existingEduIndex],
      entries: targetEntries,
    };
  } else {
    educationSectionIndex = sections.length;
    sections.push({
      id: parsedSection.id || createSectionId(),
      title: parsedSection.title || 'Education',
      layout: 'timeline',
      order: sections.length,
      enabled: true,
      text: '',
      groups: [],
      entries: targetEntries,
    });
  }

  return {
    sections: normalizeClientSections(sections),
    educationSectionIndex,
    matchedCount,
    addedCount,
    addedCoursesCount,
  };
};
