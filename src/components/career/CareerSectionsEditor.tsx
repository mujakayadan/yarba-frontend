import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { useState } from 'react';
import { currentMonthValue, getWorkExperienceDateErrors } from '../../utils/workExperienceDates';
import type {
  AwardData,
  CareerSummaryData,
  CertificationData,
  EducationData,
  NormalizedResumeContent,
  PersonalInfoData,
  ProjectData,
  PublicationData,
  SkillCategoryData,
  WorkExperienceData,
} from './careerSections';

export const TagInputField: React.FC<{
  label: string;
  buttonLabel?: string;
  placeholder?: string;
  onAdd: (value: string) => void;
}> = ({ label, buttonLabel = 'Add', placeholder, onAdd }) => {
  const [draft, setDraft] = useState('');

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        gap: 1,
        mt: 1,
      }}
    >
      <TextField
        size="small"
        label={label}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          }
        }}
        sx={{ flexGrow: 1 }}
      />
      <Button
        variant="outlined"
        size="small"
        onClick={commit}
        disabled={!draft.trim()}
        sx={{ minHeight: 40 }}
      >
        {buttonLabel}
      </Button>
    </Box>
  );
};

const EditableItemCard: React.FC<{
  title: string;
  removeLabel: string;
  onRemove: () => void;
  children: React.ReactNode;
}> = ({ title, removeLabel, onRemove, children }) => (
  <Paper variant="outlined" sx={{ p: 2 }}>
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1,
        mb: 1.5,
      }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
        {title}
      </Typography>
      <IconButton color="error" size="small" aria-label={removeLabel} onClick={onRemove}>
        <DeleteIcon />
      </IconButton>
    </Box>
    {children}
  </Paper>
);

const replaceAt = <T,>(items: T[], index: number, patch: Partial<T>): T[] =>
  items.map((item, idx) => (idx === index ? { ...item, ...patch } : item));

const removeAt = <T,>(items: T[], index: number): T[] => items.filter((_, idx) => idx !== index);

export const PersonalInfoEditor: React.FC<{
  value: PersonalInfoData;
  onChange: (next: PersonalInfoData) => void;
}> = ({ value, onChange }) => {
  const fields: Array<{ key: keyof PersonalInfoData; label: string; full?: boolean }> = [
    { key: 'full_name', label: 'Full Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'address', label: 'Address' },
    { key: 'linkedin', label: 'LinkedIn URL' },
    { key: 'github', label: 'GitHub URL' },
    { key: 'website', label: 'Website', full: true },
  ];

  return (
    <Grid container spacing={2}>
      {fields.map(({ key, label, full }) => (
        <Grid size={{ xs: 12, sm: full ? 12 : 6 }} key={key}>
          <TextField
            label={label}
            fullWidth
            size="small"
            value={value[key] ?? ''}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          />
        </Grid>
      ))}
    </Grid>
  );
};

export const CareerSummaryEditor: React.FC<{
  value: CareerSummaryData;
  onChange: (next: CareerSummaryData) => void;
  fullPortfolioMode?: boolean;
}> = ({ value, onChange, fullPortfolioMode = false }) => (
  <Grid container spacing={2}>
    {fullPortfolioMode ? (
      <>
        <Grid size={12}>
          <Paper
            elevation={0}
            sx={{ p: 2, mb: 1, bgcolor: 'rgba(0, 0, 0, 0.02)', borderRadius: 1 }}
          >
            <Typography variant="subtitle2" gutterBottom sx={{ color: 'text.secondary' }}>
              Preview:
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Typography variant="body1">A</Typography>
              <Chip
                label={value.default_job_title || value.job_titles[0] || 'Your Job Title'}
                size="small"
                sx={{
                  bgcolor: value.default_job_title ? 'accent.main' : 'primary.main',
                  color: 'white',
                }}
              />
              <Typography variant="body1">
                with{' '}
                <Box component="span" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                  {value.years_of_experience || '...'}
                </Box>{' '}
                years of experience {value.default_summary || '...'}
              </Typography>
            </Box>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="default-job-title-label">Default Job Title</InputLabel>
            <Select
              labelId="default-job-title-label"
              id="default-job-title"
              value={value.default_job_title || ''}
              label="Default Job Title"
              disabled={value.job_titles.length === 0}
              onChange={(e) =>
                onChange({ ...value, default_job_title: e.target.value || undefined })
              }
            >
              <MenuItem value="">
                <em>None (Auto-generate from experience)</em>
              </MenuItem>
              {value.job_titles.map((title) => (
                <MenuItem key={title} value={title}>
                  {title}
                </MenuItem>
              ))}
            </Select>
            <FormHelperText>Select a default job title to display in resumes</FormHelperText>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            size="small"
            label="Years of Experience"
            value={value.years_of_experience || ''}
            onChange={(e) => onChange({ ...value, years_of_experience: e.target.value })}
            placeholder="e.g., 5"
            slotProps={{
              input: { endAdornment: <InputAdornment position="end">years</InputAdornment> },
            }}
          />
        </Grid>
      </>
    ) : (
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          label="Job Title"
          fullWidth
          size="small"
          value={value.job_title || ''}
          onChange={(e) => onChange({ ...value, job_title: e.target.value })}
        />
      </Grid>
    )}

    <Grid size={12}>
      <TextField
        label={fullPortfolioMode ? 'Professional Summary' : 'Summary'}
        fullWidth
        multiline
        minRows={3}
        size="small"
        value={value.default_summary || ''}
        onChange={(e) => onChange({ ...value, default_summary: e.target.value })}
        helperText={
          fullPortfolioMode
            ? 'Describe your experience and expertise without mentioning job title or years.'
            : undefined
        }
      />
    </Grid>

    {fullPortfolioMode && (
      <Grid size={12}>
        <Divider sx={{ my: 1 }}>
          <Chip label="Job Titles" size="small" />
        </Divider>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 1.5 }}>
          {value.job_titles.map((title, idx) => (
            <Chip
              key={`${title}-${idx}`}
              label={title}
              color={title === value.default_job_title ? undefined : 'primary'}
              sx={{
                bgcolor: title === value.default_job_title ? 'accent.main' : undefined,
                color: title === value.default_job_title ? 'white' : undefined,
              }}
              onDelete={() => {
                const nextTitles = removeAt(value.job_titles, idx);
                onChange({
                  ...value,
                  job_titles: nextTitles,
                  default_job_title:
                    value.default_job_title === title ? undefined : value.default_job_title,
                });
              }}
            />
          ))}
          {value.job_titles.length === 0 && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No job titles added yet
            </Typography>
          )}
        </Box>
        <TagInputField
          label="New Job Title"
          buttonLabel="Add Job Title"
          onAdd={(title) =>
            !value.job_titles.includes(title) &&
            onChange({ ...value, job_titles: [...value.job_titles, title] })
          }
        />
      </Grid>
    )}
  </Grid>
);

export const SkillsEditor: React.FC<{
  items: SkillCategoryData[];
  onChange: (next: SkillCategoryData[]) => void;
  minCategories?: number;
}> = ({ items, onChange, minCategories = 0 }) => (
  <Stack spacing={2}>
    {items.map((cat, idx) => (
      <Paper key={`skill-cat-${idx}`} variant="outlined" sx={{ p: 2 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
            mb: 1.5,
          }}
        >
          <TextField
            size="small"
            label="Category"
            value={cat.category}
            onChange={(e) => onChange(replaceAt(items, idx, { category: e.target.value }))}
            sx={{ flexGrow: 1 }}
          />
          <IconButton
            color="error"
            size="small"
            aria-label={`Remove skill category ${cat.category || idx + 1}`}
            disabled={items.length <= minCategories}
            onClick={() => onChange(removeAt(items, idx))}
          >
            <DeleteIcon />
          </IconButton>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          {cat.skills.map((skill, sIdx) => (
            <Chip
              key={`${skill}-${sIdx}`}
              label={skill}
              onDelete={() =>
                onChange(replaceAt(items, idx, { skills: removeAt(cat.skills, sIdx) }))
              }
            />
          ))}
          {cat.skills.length === 0 && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No skills added yet
            </Typography>
          )}
        </Box>
        <TagInputField
          label="Add skill"
          buttonLabel="Add Skill"
          onAdd={(skill) =>
            !cat.skills.includes(skill) &&
            onChange(replaceAt(items, idx, { skills: [...cat.skills, skill] }))
          }
        />
      </Paper>
    ))}
    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() => onChange([...items, { category: `Category ${items.length + 1}`, skills: [] }])}
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Category
    </Button>
  </Stack>
);

export const WorkExperienceEditor: React.FC<{
  items: WorkExperienceData[];
  onChange: (next: WorkExperienceData[]) => void;
  structuredDates?: boolean;
}> = ({ items, onChange, structuredDates = false }) => (
  <Stack spacing={2}>
    {items.map((job, idx) => {
      const bullets = structuredDates
        ? job.responsibilities
        : job.achievements.length > 0
          ? job.achievements
          : job.responsibilities;
      const updateBullets = (nextBullets: string[]) =>
        onChange(
          replaceAt(
            items,
            idx,
            structuredDates ? { responsibilities: nextBullets } : { achievements: nextBullets }
          )
        );
      const dateErrors = structuredDates
        ? getWorkExperienceDateErrors({
            job_title: job.job_title || '',
            company: job.company || '',
            location: job.location || '',
            start_date: job.start_date || '',
            end_date: job.end_date || '',
            current: Boolean(job.current),
            responsibilities: job.responsibilities,
          })
        : {};

      return (
        <EditableItemCard
          key={`exp-${idx}`}
          title={
            job.job_title || job.company
              ? `${job.job_title || 'Position'}${job.company ? ` at ${job.company}` : ''}`
              : `Position #${idx + 1}`
          }
          removeLabel={`Remove work experience ${idx + 1}`}
          onRemove={() => onChange(removeAt(items, idx))}
        >
          <Grid container spacing={2} sx={{ mb: 1.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Job Title"
                fullWidth
                size="small"
                value={job.job_title || job.position || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { job_title: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Company"
                fullWidth
                size="small"
                value={job.company || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { company: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: structuredDates ? 4 : 6 }}>
              <TextField
                label="Location"
                fullWidth
                size="small"
                value={job.location || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { location: e.target.value }))}
              />
            </Grid>

            {structuredDates ? (
              <>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Start month"
                    type="month"
                    value={job.start_date || ''}
                    onChange={(e) =>
                      onChange(replaceAt(items, idx, { start_date: e.target.value }))
                    }
                    slotProps={{ htmlInput: { max: job.end_date || currentMonthValue() } }}
                    error={Boolean(dateErrors.startDate)}
                    helperText={dateErrors.startDate}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="End month"
                    type="month"
                    value={job.end_date || ''}
                    disabled={Boolean(job.current)}
                    onChange={(e) => onChange(replaceAt(items, idx, { end_date: e.target.value }))}
                    slotProps={{
                      htmlInput: { min: job.start_date || undefined, max: currentMonthValue() },
                    }}
                    error={Boolean(dateErrors.endDate)}
                    helperText={dateErrors.endDate}
                  />
                </Grid>
                <Grid size={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={Boolean(job.current)}
                        onChange={(e) =>
                          onChange(
                            replaceAt(items, idx, {
                              current: e.target.checked,
                              end_date: e.target.checked ? '' : job.end_date,
                            })
                          )
                        }
                      />
                    }
                    label="I currently work here"
                  />
                </Grid>
              </>
            ) : (
              <>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Time or Date Range"
                    fullWidth
                    size="small"
                    value={job.time || ''}
                    onChange={(e) => onChange(replaceAt(items, idx, { time: e.target.value }))}
                    helperText="Example: 2022–Present"
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    label="Description"
                    fullWidth
                    multiline
                    minRows={2}
                    size="small"
                    value={job.description || ''}
                    onChange={(e) =>
                      onChange(replaceAt(items, idx, { description: e.target.value }))
                    }
                  />
                </Grid>
              </>
            )}
          </Grid>

          <Typography variant="subtitle2" gutterBottom>
            {structuredDates ? 'Responsibilities' : 'Achievements / Responsibilities'}
          </Typography>
          <Stack spacing={1} sx={{ mb: 1 }}>
            {bullets.map((bullet, bIdx) => (
              <Box key={`bullet-${bIdx}`} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  value={bullet}
                  onChange={(e) =>
                    updateBullets(bullets.map((item, i) => (i === bIdx ? e.target.value : item)))
                  }
                />
                <IconButton
                  size="small"
                  color="error"
                  aria-label={`Remove bullet ${bIdx + 1}`}
                  onClick={() => updateBullets(removeAt(bullets, bIdx))}
                >
                  <DeleteIcon />
                </IconButton>
              </Box>
            ))}
          </Stack>
          <TagInputField
            label={structuredDates ? 'New Responsibility' : 'Add bullet'}
            onAdd={(value) => updateBullets([...bullets, value])}
          />
        </EditableItemCard>
      );
    })}

    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() =>
        onChange([
          ...items,
          {
            job_title: '',
            company: '',
            location: '',
            start_date: '',
            end_date: '',
            current: false,
            time: '',
            responsibilities: [],
            achievements: [],
          },
        ])
      }
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Work Experience
    </Button>
  </Stack>
);

export const EducationEditor: React.FC<{
  items: EducationData[];
  onChange: (next: EducationData[]) => void;
}> = ({ items, onChange }) => (
  <Stack spacing={2}>
    {items.map((edu, idx) => {
      const courses = edu.transcript.length > 0 ? edu.transcript : edu.courses;
      const updateCourses = (nextCourses: string[]) =>
        onChange(replaceAt(items, idx, { transcript: nextCourses }));

      return (
        <EditableItemCard
          key={`edu-${idx}`}
          title={
            edu.degree || edu.university_name || edu.institution
              ? `${edu.degree_type ? `${edu.degree_type} in ` : ''}${edu.degree || 'Education'} at ${edu.university_name || edu.institution || ''}`
              : `Education #${idx + 1}`
          }
          removeLabel={`Remove education ${idx + 1}`}
          onRemove={() => onChange(removeAt(items, idx))}
        >
          <Grid container spacing={2} sx={{ mb: 1.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Degree Type"
                value={edu.degree_type || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { degree_type: e.target.value }))}
                placeholder="e.g., Bachelor's Degree"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Degree"
                value={edu.degree || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { degree: e.target.value }))}
                placeholder="e.g., Computer Science"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="University/Institution"
                value={edu.university_name || edu.institution || ''}
                onChange={(e) =>
                  onChange(replaceAt(items, idx, { university_name: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Time Period"
                value={edu.time || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { time: e.target.value }))}
                placeholder="e.g., 2020 - 2024"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Location"
                value={edu.location || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { location: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="GPA"
                value={edu.GPA || ''}
                onChange={(e) => onChange(replaceAt(items, idx, { GPA: e.target.value }))}
              />
            </Grid>
          </Grid>

          <Typography variant="subtitle2" gutterBottom>
            Courses / Transcript
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
            {courses.map((course, cIdx) => (
              <Chip
                key={`${course}-${cIdx}`}
                label={course}
                onDelete={() => updateCourses(removeAt(courses, cIdx))}
              />
            ))}
          </Box>
          <TagInputField
            label="New Course"
            buttonLabel="Add Course"
            onAdd={(course) => updateCourses([...courses, course])}
          />
        </EditableItemCard>
      );
    })}

    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() =>
        onChange([
          ...items,
          {
            degree_type: '',
            degree: '',
            university_name: '',
            time: '',
            location: '',
            GPA: '',
            transcript: [],
            courses: [],
          },
        ])
      }
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Education
    </Button>
  </Stack>
);

export const ProjectsEditor: React.FC<{
  items: ProjectData[];
  onChange: (next: ProjectData[]) => void;
}> = ({ items, onChange }) => (
  <Stack spacing={2}>
    {items.map((project, idx) => (
      <EditableItemCard
        key={`proj-${idx}`}
        title={project.name || `Project #${idx + 1}`}
        removeLabel={`Remove project ${idx + 1}`}
        onRemove={() => onChange(removeAt(items, idx))}
      >
        <Grid container spacing={2} sx={{ mb: 1.5 }}>
          <Grid size={{ xs: 12, sm: 8 }}>
            <TextField
              fullWidth
              size="small"
              label="Project Name"
              value={project.name || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { name: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Date"
              value={project.date || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { date: e.target.value }))}
              placeholder="e.g., 2023"
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Project Link"
              value={project.link || project.url || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { link: e.target.value }))}
              placeholder="e.g., https://github.com/user/project"
            />
          </Grid>
        </Grid>

        <Typography variant="subtitle2" gutterBottom>
          Project Details
        </Typography>
        <Stack spacing={1} sx={{ mb: 1 }}>
          {project.bullet_points.map((point, pIdx) => (
            <Box key={`pt-${pIdx}`} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TextField
                fullWidth
                size="small"
                value={point}
                onChange={(e) =>
                  onChange(
                    replaceAt(items, idx, {
                      bullet_points: project.bullet_points.map((b, i) =>
                        i === pIdx ? e.target.value : b
                      ),
                    })
                  )
                }
              />
              <IconButton
                size="small"
                color="error"
                aria-label={`Remove project detail ${pIdx + 1}`}
                onClick={() =>
                  onChange(
                    replaceAt(items, idx, {
                      bullet_points: removeAt(project.bullet_points, pIdx),
                    })
                  )
                }
              >
                <DeleteIcon />
              </IconButton>
            </Box>
          ))}
        </Stack>
        <TagInputField
          label="New Detail"
          buttonLabel="Add Detail"
          onAdd={(point) =>
            onChange(
              replaceAt(items, idx, {
                bullet_points: [...project.bullet_points, point],
              })
            )
          }
        />
      </EditableItemCard>
    ))}

    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() =>
        onChange([...items, { name: '', bullet_points: [], technologies: [], date: '', link: '' }])
      }
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Project
    </Button>
  </Stack>
);

export const CertificationsEditor: React.FC<{
  items: CertificationData[];
  onChange: (next: CertificationData[]) => void;
}> = ({ items, onChange }) => (
  <Stack spacing={2}>
    {items.map((cert, idx) => (
      <EditableItemCard
        key={`cert-${idx}`}
        title={cert.name || `Certification #${idx + 1}`}
        removeLabel={`Remove certification ${idx + 1}`}
        onRemove={() => onChange(removeAt(items, idx))}
      >
        <Grid container spacing={2}>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Certification Name"
              value={cert.name || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { name: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Issuer"
              value={cert.issuer || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { issuer: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Date"
              value={cert.date || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { date: e.target.value }))}
              placeholder="e.g., Jan, 2023"
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="URL"
              value={cert.url || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { url: e.target.value }))}
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Description"
              multiline
              rows={2}
              value={cert.description || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { description: e.target.value }))}
            />
          </Grid>
        </Grid>
      </EditableItemCard>
    ))}

    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() =>
        onChange([...items, { name: '', issuer: '', date: '', url: '', description: '' }])
      }
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Certification
    </Button>
  </Stack>
);

export const AwardsEditor: React.FC<{
  items: AwardData[];
  onChange: (next: AwardData[]) => void;
}> = ({ items, onChange }) => (
  <Stack spacing={2}>
    {items.map((award, idx) => (
      <EditableItemCard
        key={`award-${idx}`}
        title={award.name || award.title || `Award #${idx + 1}`}
        removeLabel={`Remove award ${idx + 1}`}
        onRemove={() => onChange(removeAt(items, idx))}
      >
        <Grid container spacing={2}>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Award Name"
              value={award.name || award.title || ''}
              onChange={(e) =>
                onChange(replaceAt(items, idx, { name: e.target.value, title: e.target.value }))
              }
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Explanation"
              multiline
              rows={3}
              value={award.explanation || award.description || ''}
              onChange={(e) =>
                onChange(
                  replaceAt(items, idx, {
                    explanation: e.target.value,
                    description: e.target.value,
                  })
                )
              }
            />
          </Grid>
        </Grid>
      </EditableItemCard>
    ))}

    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() => onChange([...items, { name: '', explanation: '' }])}
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Award
    </Button>
  </Stack>
);

export const PublicationsEditor: React.FC<{
  items: PublicationData[];
  onChange: (next: PublicationData[]) => void;
}> = ({ items, onChange }) => (
  <Stack spacing={2}>
    {items.map((pub, idx) => (
      <EditableItemCard
        key={`pub-${idx}`}
        title={pub.name || pub.title || `Publication #${idx + 1}`}
        removeLabel={`Remove publication ${idx + 1}`}
        onRemove={() => onChange(removeAt(items, idx))}
      >
        <Grid container spacing={2}>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Publication Title"
              value={pub.name || pub.title || ''}
              onChange={(e) =>
                onChange(replaceAt(items, idx, { name: e.target.value, title: e.target.value }))
              }
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Publisher"
              value={pub.publisher || ''}
              onChange={(e) => onChange(replaceAt(items, idx, { publisher: e.target.value }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Date/Time"
              value={pub.time || pub.date || ''}
              onChange={(e) =>
                onChange(replaceAt(items, idx, { time: e.target.value, date: e.target.value }))
              }
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="Link/URL"
              value={pub.link || pub.url || ''}
              onChange={(e) =>
                onChange(replaceAt(items, idx, { link: e.target.value, url: e.target.value }))
              }
            />
          </Grid>
        </Grid>
      </EditableItemCard>
    ))}

    <Button
      variant="outlined"
      startIcon={<AddIcon />}
      onClick={() =>
        onChange([...items, { name: '', publisher: '', link: '', time: '', authors: [] }])
      }
      sx={{ alignSelf: 'flex-start' }}
    >
      Add Publication
    </Button>
  </Stack>
);

export const CareerSectionsEditor: React.FC<{
  content: NormalizedResumeContent;
  onChange: (next: NormalizedResumeContent) => void;
}> = ({ content, onChange }) => {
  const accordions: Array<{ title: string; defaultExpanded?: boolean; body: React.ReactNode }> = [
    {
      title: 'Career Summary',
      defaultExpanded: true,
      body: (
        <CareerSummaryEditor
          value={content.career_summary}
          onChange={(career_summary) => onChange({ ...content, career_summary })}
        />
      ),
    },
    {
      title: 'Personal Information',
      defaultExpanded: true,
      body: (
        <PersonalInfoEditor
          value={content.personal_information}
          onChange={(personal_information) => onChange({ ...content, personal_information })}
        />
      ),
    },
    {
      title: 'Skills',
      defaultExpanded: true,
      body: (
        <SkillsEditor
          items={content.skills}
          onChange={(skills) => onChange({ ...content, skills })}
        />
      ),
    },
    {
      title: 'Work Experience',
      defaultExpanded: true,
      body: (
        <WorkExperienceEditor
          items={content.work_experience}
          onChange={(work_experience) => onChange({ ...content, work_experience })}
        />
      ),
    },
    {
      title: 'Education',
      body: (
        <EducationEditor
          items={content.education}
          onChange={(education) => onChange({ ...content, education })}
        />
      ),
    },
    {
      title: 'Projects',
      body: (
        <ProjectsEditor
          items={content.projects}
          onChange={(projects) => onChange({ ...content, projects })}
        />
      ),
    },
    {
      title: 'Awards',
      body: (
        <AwardsEditor
          items={content.awards}
          onChange={(awards) => onChange({ ...content, awards })}
        />
      ),
    },
    {
      title: 'Publications',
      body: (
        <PublicationsEditor
          items={content.publications}
          onChange={(publications) => onChange({ ...content, publications })}
        />
      ),
    },
    {
      title: 'Certifications',
      body: (
        <CertificationsEditor
          items={content.certifications}
          onChange={(certifications) => onChange({ ...content, certifications })}
        />
      ),
    },
  ];

  return (
    <Box>
      {accordions.map(({ title, defaultExpanded, body }) => (
        <Accordion key={title} defaultExpanded={defaultExpanded}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1">{title}</Typography>
          </AccordionSummary>
          <AccordionDetails>{body}</AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
};
