import {
  EmojiEvents as AwardIcon,
  Business as BusinessIcon,
  CalendarToday as CalendarIcon,
  Code as CodeIcon,
  Description as DescriptionIcon,
  ExpandMore as ExpandMoreIcon,
  Link as LinkIcon,
  LocationOn as LocationIcon,
  School as SchoolIcon,
  Work as WorkIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Link,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { alpha } from '@mui/material/styles';
import type React from 'react';
import { formatDateRange } from '../../utils/date';
import { safeExternalHref } from '../../utils/openUrl';
import {
  type AwardData,
  type CareerSectionKey,
  type CareerSummaryData,
  type CertificationData,
  type EducationData,
  normalizeAwards,
  normalizeCareerSummary,
  normalizeCertifications,
  normalizeEducation,
  normalizePersonalInfo,
  normalizeProjects,
  normalizePublications,
  normalizeSkills,
  normalizeWorkExperience,
  type PersonalInfoData,
  type ProjectData,
  type PublicationData,
  type SkillCategoryData,
  type WorkExperienceData,
} from './careerSections';

export interface CareerSectionItem {
  key: CareerSectionKey;
  title: string;
  data: unknown;
  defaultExpanded?: boolean;
}

const formatMonthYearLabel = (value?: string): string => {
  if (!value) return '';
  if (value.length <= 4) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
};

const EmptySectionText: React.FC<{ text: string }> = ({ text }) => (
  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
    {text}
  </Typography>
);

const LabeledValue: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <Box>
    <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
      {label}
    </Typography>
    {children}
  </Box>
);

const PersonalInfoSection: React.FC<{ data: PersonalInfoData }> = ({ data }) => {
  const websiteHref = safeExternalHref(data.website);
  const linkedinHref = safeExternalHref(data.linkedin);
  const githubHref = safeExternalHref(data.github);

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <Stack spacing={1}>
          {data.full_name && (
            <LabeledValue label="Full Name">
              <Typography variant="body2">{data.full_name}</Typography>
            </LabeledValue>
          )}
          {data.email && (
            <LabeledValue label="Email">
              <Typography variant="body2">{data.email}</Typography>
            </LabeledValue>
          )}
          {data.phone && (
            <LabeledValue label="Phone">
              <Typography variant="body2">{data.phone}</Typography>
            </LabeledValue>
          )}
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <Stack spacing={1}>
          {data.address && (
            <LabeledValue label="Address">
              <Typography variant="body2">{data.address}</Typography>
            </LabeledValue>
          )}
          {data.website && (
            <LabeledValue label="Website">
              <Typography variant="body2">
                {websiteHref ? (
                  <Link href={websiteHref} target="_blank" rel="noopener noreferrer">
                    {data.website}
                  </Link>
                ) : (
                  data.website
                )}
              </Typography>
            </LabeledValue>
          )}
          {(linkedinHref || githubHref) && (
            <LabeledValue label="Profiles">
              <Stack direction="row" spacing={1}>
                {linkedinHref && (
                  <Chip
                    size="small"
                    label="LinkedIn"
                    component="a"
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    clickable
                  />
                )}
                {githubHref && (
                  <Chip
                    size="small"
                    label="GitHub"
                    component="a"
                    href={githubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    clickable
                  />
                )}
              </Stack>
            </LabeledValue>
          )}
        </Stack>
      </Grid>
      {data.summary && (
        <Grid size={12}>
          <LabeledValue label="Summary">
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {data.summary}
            </Typography>
          </LabeledValue>
        </Grid>
      )}
    </Grid>
  );
};

const CareerSummarySection: React.FC<{ data: CareerSummaryData }> = ({ data }) => {
  const primaryTitle = data.default_job_title || data.job_title || (data.job_titles[0] ?? '');

  if (primaryTitle && data.years_of_experience && data.default_summary) {
    const allTitles = [...data.job_titles];
    if (!allTitles.includes(primaryTitle)) {
      allTitles.push(primaryTitle);
    }
    const chipWidth = Math.max(...allTitles.map((t) => t.length), 12) * 7 + 16;
    const otherTitles = data.job_titles.filter((t) => t !== primaryTitle);
    const midpoint = Math.ceil(otherTitles.length / 2);
    const firstHalf = otherTitles.slice(0, midpoint);
    const secondHalf = otherTitles.slice(midpoint);

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pl: { xs: 0, sm: 3 } }}>
        {firstHalf.map((title) => (
          <Chip key={title} label={title} color="primary" size="small" sx={{ width: chipWidth }} />
        ))}
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Typography variant="body1">A</Typography>
          <Chip
            label={primaryTitle}
            size="small"
            sx={{
              bgcolor: data.default_job_title ? 'accent.main' : 'primary.main',
              color: 'white',
              minWidth: Math.min(chipWidth, 240),
            }}
          />
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
            with{' '}
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                fontWeight: 'bold',
                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                borderRadius: 1,
                px: 1,
                py: 0.25,
                mx: 0.25,
                border: '1px solid rgba(25, 118, 210, 0.3)',
                color: 'primary.main',
              }}
            >
              {data.years_of_experience}
            </Box>{' '}
            years of experience {data.default_summary}
          </Typography>
        </Box>
        {secondHalf.map((title) => (
          <Chip key={title} label={title} color="primary" size="small" sx={{ width: chipWidth }} />
        ))}
      </Box>
    );
  }

  if (!data.default_summary && !data.job_title && data.job_titles.length === 0) {
    return <EmptySectionText text="No professional summary provided yet." />;
  }

  return (
    <Stack spacing={1.5}>
      {primaryTitle && (
        <LabeledValue label="Job Title">
          <Typography variant="body2">{primaryTitle}</Typography>
        </LabeledValue>
      )}
      {data.job_titles.length > 0 && (
        <LabeledValue label="Job Titles">
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
            {data.job_titles.map((title) => (
              <Chip key={title} label={title} size="small" />
            ))}
          </Stack>
        </LabeledValue>
      )}
      {data.years_of_experience && (
        <LabeledValue label="Experience">
          <Typography variant="body2">{data.years_of_experience} years</Typography>
        </LabeledValue>
      )}
      {data.default_summary && (
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {data.default_summary}
        </Typography>
      )}
    </Stack>
  );
};

const SKILL_COLORS = ['primary', 'secondary', 'success', 'info', 'warning'] as const;

const SkillsSection: React.FC<{ items: SkillCategoryData[] }> = ({ items }) => {
  if (items.length === 0) {
    return <EmptySectionText text="No skills added yet" />;
  }

  return (
    <Grid container spacing={2}>
      {items.map((category, index) => {
        const color = SKILL_COLORS[index % SKILL_COLORS.length];
        return (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={`${category.category}-${index}`}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="subtitle2" color={`${color}.main`} gutterBottom>
                  {category.category || 'Skills'}
                </Typography>
                {category.skills.length > 0 ? (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {category.skills.map((skill) => (
                      <Chip
                        key={skill}
                        label={skill}
                        color={color}
                        variant="outlined"
                        size="small"
                      />
                    ))}
                  </Box>
                ) : (
                  <EmptySectionText text="No skills in this category" />
                )}
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
};

const WorkExperienceSection: React.FC<{ items: WorkExperienceData[] }> = ({ items }) => {
  const valid = items.filter((job) => job.job_title || job.position || job.company);
  if (valid.length === 0) {
    return <EmptySectionText text="No work experience added yet" />;
  }

  return (
    <Stack spacing={2.5}>
      {valid.map((job, index) => {
        const period = job.time || formatDateRange(job.start_date, job.end_date, job.current);
        const bullets = job.achievements.length > 0 ? job.achievements : job.responsibilities;
        return (
          <Paper
            key={`${job.company}-${job.job_title}-${index}`}
            variant="outlined"
            sx={{ p: 2.5 }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                gap: 1,
                mb: 1,
              }}
            >
              <Box>
                <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold' }}>
                  {job.job_title || job.position || 'Untitled Position'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
                  <BusinessIcon fontSize="small" color="action" />
                  <Typography variant="body2">{job.company}</Typography>
                </Box>
                {job.location && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
                    <LocationIcon fontSize="small" color="action" />
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {job.location}
                    </Typography>
                  </Box>
                )}
              </Box>
              {period && (
                <Chip
                  label={period}
                  size="small"
                  color="secondary"
                  sx={{ alignSelf: 'flex-start' }}
                />
              )}
            </Box>
            {job.description && (
              <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                {job.description}
              </Typography>
            )}
            {bullets.length > 0 && (
              <List dense sx={{ pl: 2, mt: 1 }}>
                {bullets.map((bullet, bIdx) => (
                  <ListItem
                    key={`${bIdx}-${bullet.slice(0, 16)}`}
                    sx={{ py: 0.2, display: 'list-item', listStyleType: 'disc' }}
                  >
                    <ListItemText
                      primary={bullet}
                      slotProps={{ primary: { variant: 'body2' } }}
                      sx={{ m: 0 }}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>
        );
      })}
    </Stack>
  );
};

const EducationSection: React.FC<{ items: EducationData[] }> = ({ items }) => {
  const valid = items.filter(
    (edu) => edu.institution || edu.university_name || edu.degree || edu.field_of_study
  );
  if (valid.length === 0) {
    return <EmptySectionText text="No education details added yet" />;
  }

  return (
    <Stack spacing={2.5}>
      {valid.map((edu, index) => {
        const period = edu.time || formatDateRange(edu.start_date, edu.end_date, edu.current);
        const courses = edu.transcript.length > 0 ? edu.transcript : edu.courses;
        const degreeTitle = edu.degree_type
          ? `${edu.degree_type}${edu.degree ? ` in ${edu.degree}` : ''}`
          : edu.degree || edu.field_of_study || '';
        return (
          <Paper
            key={`${edu.university_name}-${edu.degree}-${index}`}
            variant="outlined"
            sx={{ p: 2.5 }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                gap: 1,
              }}
            >
              <Box>
                <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold' }}>
                  {degreeTitle}
                </Typography>
                <Typography variant="body1">{edu.institution || edu.university_name}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {[period, edu.field_of_study, edu.location].filter(Boolean).join(' • ')}
                </Typography>
              </Box>
              {edu.GPA && (
                <Chip
                  label={`GPA: ${edu.GPA}`}
                  size="small"
                  color="primary"
                  sx={{ alignSelf: 'flex-start' }}
                />
              )}
            </Box>
            {edu.description && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                {edu.description}
              </Typography>
            )}
            {courses.length > 0 && (
              <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {courses.map((course) => (
                  <Chip key={course} label={course} size="small" variant="outlined" />
                ))}
              </Box>
            )}
          </Paper>
        );
      })}
    </Stack>
  );
};

const ProjectsSection: React.FC<{ items: ProjectData[] }> = ({ items }) => {
  const valid = items.filter((p) => p.name);
  if (valid.length === 0) {
    return <EmptySectionText text="No projects added yet" />;
  }

  return (
    <Stack spacing={2}>
      {valid.map((project, index) => {
        const rawLink = project.link || project.url;
        const safeHref = safeExternalHref(rawLink);
        const period =
          project.date || formatDateRange(project.start_date, project.end_date, project.current);

        return (
          <Card key={`${project.name}-${index}`} variant="outlined">
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  gap: 0.5,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold' }}>
                    {project.name}
                  </Typography>
                  {safeHref && (
                    <Tooltip title="View Project">
                      <IconButton
                        size="small"
                        component="a"
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Link to ${project.name}`}
                      >
                        <LinkIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
                {period && (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {period}
                  </Typography>
                )}
              </Box>

              {rawLink && (
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  Link:{' '}
                  {safeHref ? (
                    <Link href={safeHref} target="_blank" rel="noopener noreferrer">
                      {rawLink}
                    </Link>
                  ) : (
                    rawLink
                  )}
                </Typography>
              )}

              {project.description && (
                <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                  {project.description}
                </Typography>
              )}

              {project.bullet_points.length > 0 && (
                <List dense sx={{ pl: 2, mt: 1 }}>
                  {project.bullet_points.map((point, pIdx) => (
                    <ListItem
                      key={`${pIdx}-${point.slice(0, 16)}`}
                      sx={{ py: 0.2, display: 'list-item', listStyleType: 'disc' }}
                    >
                      <ListItemText
                        primary={point}
                        slotProps={{ primary: { variant: 'body2' } }}
                        sx={{ m: 0 }}
                      />
                    </ListItem>
                  ))}
                </List>
              )}

              {project.technologies.length > 0 && (
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
                  {project.technologies.map((tech) => (
                    <Chip key={tech} label={tech} size="small" variant="outlined" />
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        );
      })}
    </Stack>
  );
};

const CertificationsSection: React.FC<{ items: CertificationData[] }> = ({ items }) => {
  const valid = items.filter((cert) => cert.name);
  if (valid.length === 0) {
    return <EmptySectionText text="No certifications added yet" />;
  }

  return (
    <Grid container spacing={2}>
      {valid.map((cert, index) => {
        const safeHref = safeExternalHref(cert.url);
        return (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={`${cert.name}-${index}`}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="subtitle2" color="primary" gutterBottom>
                  {cert.name}
                </Typography>
                <Stack spacing={0.5}>
                  {cert.issuer && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <BusinessIcon fontSize="small" color="action" />
                      <Typography variant="body2">{cert.issuer}</Typography>
                    </Box>
                  )}
                  {cert.date && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <CalendarIcon fontSize="small" color="action" />
                      <Typography variant="body2">{formatMonthYearLabel(cert.date)}</Typography>
                    </Box>
                  )}
                  {cert.description && (
                    <Typography variant="body2" sx={{ color: 'text.secondary', pt: 0.5 }}>
                      {cert.description}
                    </Typography>
                  )}
                  {safeHref && (
                    <Button
                      variant="text"
                      size="small"
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{ alignSelf: 'flex-start', px: 0 }}
                    >
                      View Certificate
                    </Button>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
};

const AwardsSection: React.FC<{ items: AwardData[] }> = ({ items }) => {
  const valid = items.filter((award) => award.name || award.title);
  if (valid.length === 0) {
    return <EmptySectionText text="No awards added yet" />;
  }

  return (
    <List disablePadding>
      {valid.map((award, index) => (
        <ListItem
          key={`${award.name ?? award.title}-${index}`}
          alignItems="flex-start"
          disablePadding
          sx={{ mb: 2 }}
        >
          <Avatar sx={{ bgcolor: 'secondary.main', mr: 2 }}>
            <AwardIcon />
          </Avatar>
          <ListItemText
            primary={award.title || award.name}
            slotProps={{ secondary: { component: 'div' } }}
            secondary={
              <>
                {(award.issuer || award.date) && (
                  <Typography component="span" variant="body2" sx={{ color: 'text.primary' }}>
                    {[award.issuer, formatMonthYearLabel(award.date)].filter(Boolean).join(' — ')}
                  </Typography>
                )}
                {(award.description || award.explanation) && (
                  <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                    {award.description || award.explanation}
                  </Typography>
                )}
              </>
            }
          />
        </ListItem>
      ))}
    </List>
  );
};

const PublicationsSection: React.FC<{ items: PublicationData[] }> = ({ items }) => {
  const valid = items.filter((pub) => pub.name || pub.title);
  if (valid.length === 0) {
    return <EmptySectionText text="No publications added yet" />;
  }

  return (
    <List disablePadding>
      {valid.map((pub, index) => {
        const rawLink = pub.url || pub.link;
        const safeHref = safeExternalHref(rawLink);
        const dateLabel = formatMonthYearLabel(pub.date || pub.time);
        return (
          <ListItem
            key={`${pub.name ?? pub.title}-${index}`}
            alignItems="flex-start"
            disablePadding
            sx={{ mb: 2 }}
          >
            <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
              <DescriptionIcon />
            </Avatar>
            <ListItemText
              slotProps={{ secondary: { component: 'div' } }}
              primary={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography variant="subtitle2">{pub.title || pub.name}</Typography>
                  {safeHref && (
                    <IconButton
                      size="small"
                      component="a"
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open publication ${pub.title || pub.name}`}
                    >
                      <LinkIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              }
              secondary={
                <>
                  {(pub.publisher || dateLabel) && (
                    <Typography component="span" variant="body2" sx={{ color: 'text.primary' }}>
                      {[pub.publisher, dateLabel].filter(Boolean).join(' — ')}
                    </Typography>
                  )}
                  {rawLink && (
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                      Link:{' '}
                      {safeHref ? (
                        <Link href={safeHref} target="_blank" rel="noopener noreferrer">
                          {rawLink}
                        </Link>
                      ) : (
                        rawLink
                      )}
                    </Typography>
                  )}
                  {pub.authors.length > 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                      Authors: {pub.authors.join(', ')}
                    </Typography>
                  )}
                  {pub.description && (
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                      {pub.description}
                    </Typography>
                  )}
                </>
              }
            />
          </ListItem>
        );
      })}
    </List>
  );
};

const SECTION_ICONS: Partial<Record<CareerSectionKey, React.ReactNode>> = {
  work_experience: <WorkIcon fontSize="small" sx={{ mr: 1 }} />,
  education: <SchoolIcon fontSize="small" sx={{ mr: 1 }} />,
  projects: <CodeIcon fontSize="small" sx={{ mr: 1 }} />,
  awards: <AwardIcon fontSize="small" sx={{ mr: 1 }} />,
};

export const CareerSectionView: React.FC<{
  section: CareerSectionKey;
  data: unknown;
  sortByDate?: boolean;
}> = ({ section, data, sortByDate = false }) => {
  switch (section) {
    case 'personal_information':
      return <PersonalInfoSection data={normalizePersonalInfo(data)} />;
    case 'career_summary':
      return <CareerSummarySection data={normalizeCareerSummary(data)} />;
    case 'skills':
      return <SkillsSection items={normalizeSkills(data)} />;
    case 'work_experience':
      return <WorkExperienceSection items={normalizeWorkExperience(data, sortByDate)} />;
    case 'education':
      return <EducationSection items={normalizeEducation(data, sortByDate)} />;
    case 'projects':
      return <ProjectsSection items={normalizeProjects(data, sortByDate)} />;
    case 'certifications':
      return <CertificationsSection items={normalizeCertifications(data, sortByDate)} />;
    case 'awards':
      return <AwardsSection items={normalizeAwards(data)} />;
    case 'publications':
      return <PublicationsSection items={normalizePublications(data, sortByDate)} />;
  }
};

export const CareerSectionsView: React.FC<{
  sections: CareerSectionItem[];
  variant?: 'cards' | 'accordions';
  sortByDate?: boolean;
}> = ({ sections, variant = 'cards', sortByDate = false }) => (
  <>
    {sections.map(({ key, title, data, defaultExpanded }) => {
      if (!data) {
        return null;
      }

      if (variant === 'accordions') {
        return (
          <Accordion key={key} defaultExpanded={defaultExpanded}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
                {SECTION_ICONS[key]}
                {title}
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <CareerSectionView section={key} data={data} sortByDate={sortByDate} />
            </AccordionDetails>
          </Accordion>
        );
      }

      return (
        <Paper key={key} elevation={0} sx={{ mb: 2, p: 2, bgcolor: 'grey.50' }}>
          <Typography
            variant="h6"
            component="div"
            gutterBottom
            color="primary"
            sx={{ fontSize: '1.1rem' }}
          >
            {title}
          </Typography>
          <Divider sx={{ mb: 1.5 }} />
          <CareerSectionView section={key} data={data} sortByDate={sortByDate} />
        </Paper>
      );
    })}
  </>
);
