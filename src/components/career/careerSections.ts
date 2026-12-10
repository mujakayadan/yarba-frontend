import { sortByDateDesc } from '../../utils/dateSort';

export type CareerSectionKey =
  | 'personal_information'
  | 'career_summary'
  | 'skills'
  | 'work_experience'
  | 'education'
  | 'projects'
  | 'certifications'
  | 'awards'
  | 'publications';

export interface PersonalInfoData {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  linkedin?: string;
  github?: string;
  summary?: string;
}

export interface CareerSummaryData {
  job_title?: string;
  default_job_title?: string;
  job_titles: string[];
  years_of_experience?: string;
  default_summary?: string;
}

export interface SkillCategoryData {
  category: string;
  skills: string[];
}

export interface WorkExperienceData {
  job_title?: string;
  position?: string;
  company?: string;
  location?: string;
  time?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  description?: string;
  responsibilities: string[];
  achievements: string[];
}

export interface EducationData {
  degree_type?: string;
  degree?: string;
  institution?: string;
  university_name?: string;
  field_of_study?: string;
  location?: string;
  time?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  GPA?: string;
  description?: string;
  transcript: string[];
  courses: string[];
}

export interface ProjectData {
  name?: string;
  date?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  link?: string;
  url?: string;
  description?: string;
  bullet_points: string[];
  technologies: string[];
}

export interface CertificationData {
  name?: string;
  issuer?: string;
  date?: string;
  url?: string;
  description?: string;
}

export interface AwardData {
  name?: string;
  title?: string;
  explanation?: string;
  issuer?: string;
  date?: string;
  description?: string;
}

export interface PublicationData {
  name?: string;
  title?: string;
  publisher?: string;
  time?: string;
  date?: string;
  link?: string;
  url?: string;
  authors: string[];
  description?: string;
}

export interface NormalizedResumeContent {
  personal_information: PersonalInfoData;
  career_summary: CareerSummaryData;
  skills: SkillCategoryData[];
  work_experience: WorkExperienceData[];
  education: EducationData[];
  projects: ProjectData[];
  awards: AwardData[];
  publications: PublicationData[];
  certifications: CertificationData[];
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asString = (value: unknown): string =>
  typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value);

export const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((item) => asString(item)).filter(Boolean) : [];

export const parseSectionValue = (raw: unknown): unknown => {
  if (typeof raw !== 'string') {
    return raw;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

const extractArray = (raw: unknown, nestedKey?: string): unknown[] => {
  const parsed = parseSectionValue(raw);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (isRecord(parsed)) {
    if (nestedKey && Array.isArray(parsed[nestedKey])) {
      return parsed[nestedKey];
    }
    return [parsed];
  }
  return [];
};

const normalizeTupleRows = (items: unknown[]): Record<string, unknown>[] => {
  if (items.length > 0 && Array.isArray(items[0])) {
    return items.map((row) => {
      const record: Record<string, unknown> = {};
      if (Array.isArray(row)) {
        for (const pair of row) {
          if (Array.isArray(pair) && pair.length === 2) {
            record[asString(pair[0])] = pair[1];
          }
        }
      }
      return record;
    });
  }
  return items.filter(isRecord);
};

export const normalizePersonalInfo = (raw: unknown): PersonalInfoData => {
  const parsed = parseSectionValue(raw);
  if (!isRecord(parsed)) {
    return {};
  }
  return {
    full_name: asString(parsed.full_name) || undefined,
    email: asString(parsed.email) || undefined,
    phone: asString(parsed.phone) || undefined,
    address: asString(parsed.address) || undefined,
    website: asString(parsed.website) || undefined,
    linkedin: asString(parsed.linkedin) || undefined,
    github: asString(parsed.github) || undefined,
    summary: asString(parsed.summary) || undefined,
  };
};

export const normalizeCareerSummary = (raw: unknown): CareerSummaryData => {
  const parsed = parseSectionValue(raw);
  if (!isRecord(parsed)) {
    return { job_titles: [], default_summary: typeof parsed === 'string' ? parsed : undefined };
  }
  return {
    job_title: asString(parsed.job_title) || undefined,
    default_job_title: asString(parsed.default_job_title) || undefined,
    job_titles: asStringArray(parsed.job_titles),
    years_of_experience: asString(parsed.years_of_experience) || undefined,
    default_summary: asString(parsed.default_summary) || undefined,
  };
};

export const normalizeSkills = (raw: unknown): SkillCategoryData[] =>
  extractArray(raw, 'skills')
    .filter(isRecord)
    .map((item) => ({
      category: asString(item.category),
      skills: asStringArray(item.skills),
    }))
    .filter((item) => item.category || item.skills.length > 0);

export const normalizeWorkExperience = (raw: unknown, sort = false): WorkExperienceData[] => {
  const mapped = extractArray(raw, 'work_experience')
    .filter(isRecord)
    .map((item) => ({
      job_title: asString(item.job_title) || undefined,
      position: asString(item.position) || undefined,
      company: asString(item.company) || undefined,
      location: asString(item.location) || undefined,
      time: asString(item.time) || undefined,
      start_date: asString(item.start_date) || undefined,
      end_date: asString(item.end_date) || undefined,
      current: Boolean(item.current),
      description: asString(item.description) || undefined,
      responsibilities: asStringArray(item.responsibilities),
      achievements: asStringArray(item.achievements),
    }));
  return sort ? sortByDateDesc(mapped) : mapped;
};

export const normalizeEducation = (raw: unknown, sort = false): EducationData[] => {
  const mapped = extractArray(raw, 'education')
    .filter(isRecord)
    .map((item) => ({
      degree_type: asString(item.degree_type) || undefined,
      degree: asString(item.degree) || undefined,
      institution: asString(item.institution) || undefined,
      university_name: asString(item.university_name) || undefined,
      field_of_study: asString(item.field_of_study) || undefined,
      location: asString(item.location) || undefined,
      time: asString(item.time) || undefined,
      start_date: asString(item.start_date) || undefined,
      end_date: asString(item.end_date) || undefined,
      current: Boolean(item.current),
      GPA: asString(item.GPA) || undefined,
      description: asString(item.description) || undefined,
      transcript: asStringArray(item.transcript),
      courses: asStringArray(item.courses),
    }));
  return sort ? sortByDateDesc(mapped) : mapped;
};

export const normalizeProjects = (raw: unknown, sort = false): ProjectData[] => {
  const mapped = extractArray(raw, 'projects')
    .filter(isRecord)
    .map((item) => ({
      name: asString(item.name) || undefined,
      date: asString(item.date) || undefined,
      start_date: asString(item.start_date) || undefined,
      end_date: asString(item.end_date) || undefined,
      current: Boolean(item.current),
      link: asString(item.link) || undefined,
      url: asString(item.url) || undefined,
      description: asString(item.description) || undefined,
      bullet_points: asStringArray(item.bullet_points).length
        ? asStringArray(item.bullet_points)
        : asStringArray(item.achievements),
      technologies: asStringArray(item.technologies),
    }));
  return sort ? sortByDateDesc(mapped) : mapped;
};

export const normalizeCertifications = (raw: unknown, sort = false): CertificationData[] => {
  const mapped = extractArray(raw, 'certifications')
    .filter(isRecord)
    .map((item) => ({
      name: asString(item.name) || undefined,
      issuer: asString(item.issuer) || undefined,
      date: asString(item.date) || undefined,
      url: asString(item.url) || undefined,
      description: asString(item.description) || undefined,
    }));
  return sort ? sortByDateDesc(mapped) : mapped;
};

export const normalizeAwards = (raw: unknown): AwardData[] =>
  normalizeTupleRows(extractArray(raw, 'awards')).map((item) => ({
    name: asString(item.name) || undefined,
    title: asString(item.title) || undefined,
    explanation: asString(item.explanation) || undefined,
    issuer: asString(item.issuer) || undefined,
    date: asString(item.date) || undefined,
    description: asString(item.description) || undefined,
  }));

export const normalizePublications = (raw: unknown, sort = false): PublicationData[] => {
  const mapped = normalizeTupleRows(extractArray(raw, 'publications')).map((item) => ({
    name: asString(item.name) || undefined,
    title: asString(item.title) || undefined,
    publisher: asString(item.publisher) || undefined,
    time: asString(item.time) || undefined,
    date: asString(item.date) || undefined,
    link: asString(item.link) || undefined,
    url: asString(item.url) || undefined,
    authors: asStringArray(item.authors),
    description: asString(item.description) || undefined,
  }));
  return sort ? sortByDateDesc(mapped) : mapped;
};

export const normalizeResumeContent = (raw: unknown): NormalizedResumeContent => {
  const record = isRecord(raw) ? raw : {};
  return {
    personal_information: normalizePersonalInfo(record.personal_information),
    career_summary: normalizeCareerSummary(record.career_summary),
    skills: normalizeSkills(record.skills),
    work_experience: normalizeWorkExperience(record.work_experience),
    education: normalizeEducation(record.education),
    projects: normalizeProjects(record.projects),
    awards: normalizeAwards(record.awards),
    publications: normalizePublications(record.publications),
    certifications: normalizeCertifications(record.certifications),
  };
};
