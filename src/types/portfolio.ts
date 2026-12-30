export type SectionLayout = 'summary' | 'grouped_tags' | 'timeline' | 'bullets';

export interface TagGroup {
  label: string;
  tags: string[];
}

export interface SectionEntry {
  entry_id?: string;
  synced_at?: string | null;
  bullet_ids?: string[];
  title: string;
  subtitle: string;
  location: string;
  period: string;
  start_date?: string | null;
  end_date?: string | null;
  current?: boolean;
  url?: string | null;
  source_key?: string | null;
  meta: string;
  description: string;
  bullets: string[];
}

export interface PortfolioSection {
  id: string;
  title: string;
  layout: SectionLayout;
  order: number;
  enabled: boolean;
  text: string;
  groups: TagGroup[];
  entries: SectionEntry[];
}

export interface ExtractedPersonalInfo {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

export interface ParsedPortfolioData {
  sections: PortfolioSection[];
  personal_information?: ExtractedPersonalInfo | null;
}

export interface ParsedTranscriptResponse {
  section: PortfolioSection;
  source_files: string[];
}

export const createSectionId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export const createEmptyEntry = (): SectionEntry => ({
  title: '',
  subtitle: '',
  location: '',
  period: '',
  start_date: null,
  end_date: null,
  current: false,
  url: null,
  source_key: null,
  meta: '',
  description: '',
  bullets: [],
});

export const createEmptySection = (
  title: string,
  layout: SectionLayout,
  order: number
): PortfolioSection => ({
  id: createSectionId(),
  title,
  layout,
  order,
  enabled: true,
  text: '',
  groups: layout === 'grouped_tags' ? [{ label: '', tags: [] }] : [],
  entries: layout === 'timeline' || layout === 'bullets' ? [createEmptyEntry()] : [],
});

export const normalizeClientSections = (sections: PortfolioSection[]): PortfolioSection[] =>
  sections.map((section, idx) => ({
    ...section,
    id: section.id || createSectionId(),
    order: idx,
    enabled: section.enabled ?? true,
    text: section.text ?? '',
    groups: section.groups ?? [],
    entries: (section.entries ?? []).map((entry) => ({
      ...createEmptyEntry(),
      ...entry,
      bullets: entry.bullets ?? [],
    })),
  }));
