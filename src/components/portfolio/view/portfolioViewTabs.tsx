import {
  EmojiEvents as AwardsIcon,
  Category as CategoryIcon,
  Badge as CertificationsIcon,
  School as EducationIcon,
  Code as ProjectsIcon,
  MenuBook as PublicationsIcon,
  Summarize as SummarizeIcon,
  WorkHistory as WorkHistoryIcon,
} from '@mui/icons-material';
import type { ComponentType } from 'react';
import type { PortfolioViewTabProps } from '../../../types/portfolioView';
import { CareerSectionView } from '../../career/CareerSectionsView';

export interface PortfolioViewTabItem {
  label: string;
  icon: ComponentType;
}

export interface PortfolioViewTabConfig extends PortfolioViewTabItem {
  Tab: ComponentType<PortfolioViewTabProps>;
}

export const PORTFOLIO_VIEW_TAB_ITEMS: readonly PortfolioViewTabItem[] = [
  { label: 'Summary', icon: SummarizeIcon },
  { label: 'Skills', icon: CategoryIcon },
  { label: 'Work Experience', icon: WorkHistoryIcon },
  { label: 'Education', icon: EducationIcon },
  { label: 'Projects', icon: ProjectsIcon },
  { label: 'Certifications', icon: CertificationsIcon },
  { label: 'Awards', icon: AwardsIcon },
  { label: 'Publications', icon: PublicationsIcon },
];

export const PORTFOLIO_VIEW_TABS: readonly PortfolioViewTabConfig[] = [
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[0],
    Tab: ({ portfolio }) => (
      <CareerSectionView section="career_summary" data={portfolio.career_summary} />
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[1],
    Tab: ({ portfolio }) => <CareerSectionView section="skills" data={portfolio.skills} />,
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[2],
    Tab: ({ sorted }) => (
      <CareerSectionView section="work_experience" data={sorted.sortedWorkExperience} />
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[3],
    Tab: ({ sorted }) => <CareerSectionView section="education" data={sorted.sortedEducation} />,
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[4],
    Tab: ({ sorted }) => <CareerSectionView section="projects" data={sorted.sortedProjects} />,
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[5],
    Tab: ({ sorted }) => (
      <CareerSectionView section="certifications" data={sorted.sortedCertifications} />
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[6],
    Tab: ({ sorted }) => <CareerSectionView section="awards" data={sorted.sortedAwards} />,
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[7],
    Tab: ({ sorted }) => (
      <CareerSectionView section="publications" data={sorted.sortedPublications} />
    ),
  },
];
