import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { APPEARANCE_MODE_LABELS, type AppearanceMode } from '../../../theme/appearance';
import type { ProfileEditTabProps, ProfilePreferencesForm } from '../../../types/profileEdit';
import { EditSectionHeader } from './EditSectionHeader';

interface LimitFieldConfig {
  name: keyof ProfilePreferencesForm;
  label: string;
  helperText: string;
  max: number;
}

const LIMIT_GROUPS: Array<{
  title: string;
  description: string;
  fields: LimitFieldConfig[];
}> = [
  {
    title: 'Career Summary',
    description: 'Controls the length of the professional summary at the top of tailored resumes.',
    fields: [
      {
        name: 'career_summary_min_words',
        label: 'Minimum Words',
        helperText: 'Shortest summary the AI should write',
        max: 100,
      },
      {
        name: 'career_summary_max_words',
        label: 'Maximum Words',
        helperText: 'Longest summary the AI should write',
        max: 500,
      },
    ],
  },
  {
    title: 'Work Experience',
    description:
      'Limits how many jobs and bullet points the AI includes when tailoring work history for a specific role.',
    fields: [
      {
        name: 'work_experience_max_jobs',
        label: 'Maximum Jobs',
        helperText: 'Most recent roles to include on a tailored resume',
        max: 10,
      },
      {
        name: 'work_experience_bullet_points_per_job',
        label: 'Bullet Points Per Job',
        helperText: 'Achievements listed under each job entry',
        max: 10,
      },
    ],
  },
  {
    title: 'Projects',
    description: 'Sets how many projects and details appear when generating resume content.',
    fields: [
      {
        name: 'project_max_projects',
        label: 'Maximum Projects',
        helperText: 'Number of projects to highlight on a tailored resume',
        max: 10,
      },
      {
        name: 'project_bullet_points_per_project',
        label: 'Bullet Points Per Project',
        helperText: 'Details listed under each project',
        max: 10,
      },
    ],
  },
  {
    title: 'Skills',
    description:
      'Guides how the AI organizes your skills into categories and trims the list to fit the page.',
    fields: [
      {
        name: 'skills_max_categories',
        label: 'Maximum Categories',
        helperText: 'Skill groups such as Languages or Frameworks',
        max: 10,
      },
      {
        name: 'skills_min_per_category',
        label: 'Minimum Skills Per Category',
        helperText: 'Floor for skills kept in each category',
        max: 10,
      },
      {
        name: 'skills_max_per_category',
        label: 'Maximum Skills Per Category',
        helperText: 'Ceiling for skills listed in each category',
        max: 20,
      },
    ],
  },
  {
    title: 'Education',
    description: 'Caps education entries and relevant coursework included in generated documents.',
    fields: [
      {
        name: 'education_max_entries',
        label: 'Maximum Entries',
        helperText: 'Degrees or programs to include',
        max: 5,
      },
      {
        name: 'education_max_courses',
        label: 'Maximum Courses',
        helperText: 'Relevant courses listed per education entry',
        max: 10,
      },
    ],
  },
  {
    title: 'Cover Letter',
    description: 'Shapes the structure and reading level of AI-written cover letters.',
    fields: [
      {
        name: 'cover_letter_paragraphs',
        label: 'Number of Paragraphs',
        helperText: 'Body paragraphs in the generated letter',
        max: 10,
      },
      {
        name: 'cover_letter_target_age',
        label: 'Target Age',
        helperText: 'Reading level for the letter (e.g. 18 = simpler, 25 = professional)',
        max: 100,
      },
    ],
  },
  {
    title: 'Other Sections',
    description: 'Limits for awards and publications when those sections are included in a resume.',
    fields: [
      {
        name: 'awards_max_awards',
        label: 'Maximum Awards',
        helperText: 'Awards to include on a tailored resume',
        max: 10,
      },
      {
        name: 'publications_max_publications',
        label: 'Maximum Publications',
        helperText: 'Publications to include on a tailored resume',
        max: 10,
      },
    ],
  },
];

const FEATURE_TOGGLES: Array<{
  name: keyof ProfilePreferencesForm;
  label: string;
  description: string;
}> = [
  {
    name: 'feature_check_clearance',
    label: 'Check Clearance',
    description:
      'Scan job descriptions for security clearance requirements before generating a resume.',
  },
  {
    name: 'feature_auto_save',
    label: 'Auto Save',
    description: 'Automatically save your work as you edit resumes and cover letters.',
  },
];

const TEMPLATE_SELECTS: Array<{
  name: 'default_resume_template_id' | 'default_cover_letter_template_id';
  label: string;
  helperText: string;
  options: Array<{ value: string; label: string }>;
}> = [
  {
    name: 'default_resume_template_id',
    label: 'Default Resume Template',
    helperText: 'Layout and styling for newly created resumes',
    options: [
      { value: 'classic', label: 'Classic' },
      { value: 'modern', label: 'Modern' },
      { value: 'professional', label: 'Professional' },
      { value: 'elegant', label: 'Elegant' },
    ],
  },
  {
    name: 'default_cover_letter_template_id',
    label: 'Default Cover Letter Template',
    helperText: 'Layout and styling for newly created cover letters',
    options: [
      { value: 'standard', label: 'Standard' },
      { value: 'formal', label: 'Formal' },
      { value: 'creative', label: 'Creative' },
      { value: 'modern', label: 'Modern' },
    ],
  },
];

export const PreferencesEditTab: React.FC<ProfileEditTabProps> = ({
  preferences,
  onPreferenceChange,
  onNumberInputChange,
  onSwitchChange,
}) => (
  <>
    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
      These settings control how AI generates and tailors your resumes and cover letters from your
      portfolio. Adjust the limits below to match the roles you apply for.
    </Typography>

    <Accordion variant="outlined" sx={{ mb: 3 }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box>
          <Typography sx={{ fontWeight: 600 }}>Advanced generation limits</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Optional controls for section length and density. Yarba defaults work for most users.
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        {LIMIT_GROUPS.map((group, index) => (
          <Box key={group.title} sx={{ mb: index === LIMIT_GROUPS.length - 1 ? 0 : 2 }}>
            <EditSectionHeader
              first={index === 0}
              title={group.title}
              description={group.description}
            />
            <Grid container spacing={2}>
              {group.fields.map((field) => (
                <Grid size={{ xs: 12, sm: 6 }} key={field.name}>
                  <TextField
                    fullWidth
                    type="number"
                    label={field.label}
                    name={field.name}
                    value={preferences[field.name]}
                    onChange={onNumberInputChange}
                    helperText={field.helperText}
                    slotProps={{ htmlInput: { min: 0, max: field.max } }}
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        ))}
      </AccordionDetails>
    </Accordion>

    <EditSectionHeader
      title="Feature Preferences"
      description="Toggles for app behavior. Some options affect resume and cover letter generation."
    />

    <FormGroup>
      {FEATURE_TOGGLES.map((toggle) => (
        <Box key={toggle.name} sx={{ mb: 1.5 }}>
          <FormControlLabel
            control={
              <Switch
                checked={Boolean(preferences[toggle.name])}
                onChange={onSwitchChange}
                name={toggle.name}
              />
            }
            label={toggle.label}
          />
          <FormHelperText sx={{ ml: 4.5, mt: -0.5 }}>{toggle.description}</FormHelperText>
        </Box>
      ))}
    </FormGroup>

    <FormControl fullWidth sx={{ mb: 3 }}>
      <InputLabel id="theme-mode-label">Appearance</InputLabel>
      <Select
        labelId="theme-mode-label"
        name="theme_mode"
        value={preferences.theme_mode}
        label="Appearance"
        onChange={onPreferenceChange}
      >
        {(Object.keys(APPEARANCE_MODE_LABELS) as AppearanceMode[]).map((mode) => (
          <MenuItem key={mode} value={mode}>
            {APPEARANCE_MODE_LABELS[mode]}
          </MenuItem>
        ))}
      </Select>
      <FormHelperText>
        Default uses the classic gradient sidebar. Light uses a minimal sidebar. Dark uses a dark
        palette.
      </FormHelperText>
    </FormControl>

    <EditSectionHeader
      title="Default Templates"
      description="Pre-selected LaTeX templates when creating new resumes or cover letters."
    />

    <Stack spacing={2} sx={{ mb: 3 }}>
      {TEMPLATE_SELECTS.map((select) => (
        <FormControl fullWidth key={select.name}>
          <InputLabel>{select.label}</InputLabel>
          <Select
            name={select.name}
            value={preferences[select.name]}
            label={select.label}
            onChange={onPreferenceChange}
          >
            {select.options.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
          <FormHelperText>{select.helperText}</FormHelperText>
        </FormControl>
      ))}
    </Stack>
  </>
);
