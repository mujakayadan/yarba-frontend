import { School as SchoolIcon } from '@mui/icons-material';
import { Box, Button, Divider, Typography } from '@mui/material';
import type React from 'react';
import type { ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PortfolioEditForm } from '../../../hooks/usePortfolioEditForm';
import {
  AwardsEditor,
  CareerSummaryEditor,
  CertificationsEditor,
  EducationEditor,
  ProjectsEditor,
  PublicationsEditor,
  SkillsEditor,
  WorkExperienceEditor,
} from '../../career/CareerSectionsEditor';
import { PORTFOLIO_VIEW_TAB_ITEMS, type PortfolioViewTabItem } from '../view/portfolioViewTabs';

export interface PortfolioEditTabConfig extends PortfolioViewTabItem {
  Tab: ComponentType<{ form: PortfolioEditForm }>;
}

const SectionHeading: React.FC<{
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, action, children }) => (
  <>
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
        flexWrap: 'wrap',
        mb: 1,
      }}
    >
      <Typography variant="h6">{title}</Typography>
      {action}
    </Box>
    <Divider sx={{ mb: 3 }} />
    {children}
  </>
);

const EducationEditTabContent: React.FC<{ form: PortfolioEditForm }> = ({ form }) => {
  const navigate = useNavigate();
  return (
    <SectionHeading
      title="Education"
      action={
        <Button
          size="small"
          variant="outlined"
          startIcon={<SchoolIcon />}
          onClick={() => navigate('/portfolio/transcript')}
        >
          Import from Transcript
        </Button>
      }
    >
      <EducationEditor
        items={form.education.map((edu) => ({ ...edu, courses: [] }))}
        onChange={(next) =>
          form.setEducation(
            next.map((edu) => ({
              degree_type: edu.degree_type ?? '',
              degree: edu.degree ?? '',
              university_name: edu.university_name ?? '',
              time: edu.time ?? '',
              location: edu.location ?? '',
              GPA: edu.GPA ?? '',
              transcript: edu.transcript,
            }))
          )
        }
      />
    </SectionHeading>
  );
};

export const PORTFOLIO_EDIT_TABS: readonly PortfolioEditTabConfig[] = [
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[0],
    Tab: ({ form }) => (
      <SectionHeading title="Career Summary">
        <CareerSummaryEditor
          fullPortfolioMode
          value={form.careerSummary}
          onChange={(next) =>
            form.setCareerSummary({
              job_titles: next.job_titles,
              years_of_experience: next.years_of_experience ?? '',
              default_summary: next.default_summary ?? '',
              default_job_title: next.default_job_title,
            })
          }
        />
      </SectionHeading>
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[1],
    Tab: ({ form }) => (
      <SectionHeading title="Skills">
        <SkillsEditor items={form.skills} onChange={form.setSkills} minCategories={1} />
      </SectionHeading>
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[2],
    Tab: ({ form }) => (
      <SectionHeading title="Work Experience">
        <WorkExperienceEditor
          structuredDates
          items={form.workExperience.map((exp) => ({ ...exp, achievements: [] }))}
          onChange={(next) =>
            form.setWorkExperience(
              next.map((exp) => ({
                job_title: exp.job_title ?? '',
                company: exp.company ?? '',
                location: exp.location ?? '',
                start_date: exp.start_date ?? '',
                end_date: exp.end_date ?? '',
                current: Boolean(exp.current),
                responsibilities: exp.responsibilities,
              }))
            )
          }
        />
      </SectionHeading>
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[3],
    Tab: EducationEditTabContent,
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[4],
    Tab: ({ form }) => (
      <SectionHeading title="Projects">
        <ProjectsEditor
          items={form.projects.map((p) => ({ ...p, technologies: [] }))}
          onChange={(next) =>
            form.setProjects(
              next.map((p) => ({
                name: p.name ?? '',
                bullet_points: p.bullet_points,
                date: p.date ?? '',
                link: p.link ?? '',
              }))
            )
          }
        />
      </SectionHeading>
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[5],
    Tab: ({ form }) => (
      <SectionHeading title="Certifications">
        <CertificationsEditor
          items={form.certifications}
          onChange={(next) =>
            form.setCertifications(
              next.map((c) => ({
                name: c.name ?? '',
                issuer: c.issuer ?? '',
                date: c.date ?? '',
                url: c.url,
                description: c.description,
              }))
            )
          }
        />
      </SectionHeading>
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[6],
    Tab: ({ form }) => (
      <SectionHeading title="Awards">
        <AwardsEditor
          items={form.awards}
          onChange={(next) =>
            form.setAwards(
              next.map((a) => ({
                name: a.name ?? a.title ?? '',
                explanation: a.explanation ?? a.description ?? '',
              }))
            )
          }
        />
      </SectionHeading>
    ),
  },
  {
    ...PORTFOLIO_VIEW_TAB_ITEMS[7],
    Tab: ({ form }) => (
      <SectionHeading title="Publications">
        <PublicationsEditor
          items={form.publications.map((pub) => ({ ...pub, authors: [] }))}
          onChange={(next) =>
            form.setPublications(
              next.map((pub) => ({
                name: pub.name ?? pub.title ?? '',
                publisher: pub.publisher ?? '',
                link: pub.link ?? pub.url ?? '',
                time: pub.time ?? pub.date ?? '',
              }))
            )
          }
        />
      </SectionHeading>
    ),
  },
];
