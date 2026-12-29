import {
  Box,
  Chip,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  type SelectChangeEvent,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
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

export const LIMIT_GROUPS: Array<{
  title: string;
  description: string;
  fields: LimitFieldConfig[];
}> = [
  {
    title: 'Career Summary',
    description: 'Length of the professional summary at the top of tailored resumes.',
    fields: [
      {
        name: 'career_summary_min_words',
        label: 'Minimum Words',
        helperText: 'Shortest summary',
        max: 100,
      },
      {
        name: 'career_summary_max_words',
        label: 'Maximum Words',
        helperText: 'Longest summary',
        max: 500,
      },
    ],
  },
  {
    title: 'Work Experience',
    description: 'How many roles and bullet points the AI includes per tailored resume.',
    fields: [
      {
        name: 'work_experience_max_jobs',
        label: 'Maximum Jobs',
        helperText: 'Roles to include',
        max: 10,
      },
      {
        name: 'work_experience_bullet_points_per_job',
        label: 'Bullets Per Job',
        helperText: 'Points per role',
        max: 10,
      },
    ],
  },
  {
    title: 'Projects',
    description: 'How many projects and bullet points appear in generated resumes.',
    fields: [
      {
        name: 'project_max_projects',
        label: 'Maximum Projects',
        helperText: 'Projects to highlight',
        max: 10,
      },
      {
        name: 'project_bullet_points_per_project',
        label: 'Bullets Per Project',
        helperText: 'Details per project',
        max: 10,
      },
    ],
  },
  {
    title: 'Skills',
    description: 'How the AI groups and trims your skills to fit the page.',
    fields: [
      {
        name: 'skills_max_categories',
        label: 'Max Categories',
        helperText: 'Skill groups',
        max: 10,
      },
      {
        name: 'skills_min_per_category',
        label: 'Min / Category',
        helperText: 'Floor per group',
        max: 10,
      },
      {
        name: 'skills_max_per_category',
        label: 'Max / Category',
        helperText: 'Ceiling per group',
        max: 20,
      },
    ],
  },
  {
    title: 'Education',
    description: 'Caps education entries and relevant coursework included.',
    fields: [
      {
        name: 'education_max_entries',
        label: 'Maximum Entries',
        helperText: 'Degrees or programs',
        max: 5,
      },
      {
        name: 'education_max_courses',
        label: 'Maximum Courses',
        helperText: 'Courses per entry',
        max: 10,
      },
    ],
  },
  {
    title: 'Cover Letter',
    description: 'Structure and reading level of AI-written cover letters.',
    fields: [
      {
        name: 'cover_letter_paragraphs',
        label: 'Paragraphs',
        helperText: 'Body paragraphs',
        max: 10,
      },
      {
        name: 'cover_letter_target_age',
        label: 'Target Age',
        helperText: 'Reading level (18–25)',
        max: 100,
      },
    ],
  },
  {
    title: 'Awards & Publications',
    description: 'Limits for awards and publications when included in a resume.',
    fields: [
      {
        name: 'awards_max_awards',
        label: 'Maximum Awards',
        helperText: 'Awards to include',
        max: 10,
      },
      {
        name: 'publications_max_publications',
        label: 'Maximum Publications',
        helperText: 'Publications to include',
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
    helperText: 'Layout for newly created resumes',
    options: [
      { value: 'editorial', label: 'Editorial (Warm & Calm)' },
      { value: 'minimal', label: 'Minimal (Clean Sans)' },
      { value: 'classic', label: 'Classic (Traditional)' },
      { value: 'modern', label: 'Modern (Navy Sans)' },
      { value: 'academic', label: 'Academic CV' },
    ],
  },
  {
    name: 'default_cover_letter_template_id',
    label: 'Default Cover Letter Template',
    helperText: 'Layout for newly created cover letters',
    options: [
      { value: 'editorial', label: 'Editorial (Warm & Calm)' },
      { value: 'minimal', label: 'Minimal (Clean Sans)' },
      { value: 'standard', label: 'Classic (Traditional)' },
      { value: 'modern', label: 'Modern (Navy Sans)' },
    ],
  },
];

export const PreferencesEditTab: React.FC<ProfileEditTabProps> = ({
  preferences,
  onPreferenceChange,
  onNumberInputChange,
  onSwitchChange,
}) => {
  const isDynamic = preferences.selection_mode !== 'manual';
  const visibleLimitGroups = isDynamic
    ? LIMIT_GROUPS.filter((group) => group.title === 'Cover Letter')
    : LIMIT_GROUPS;

  const handleSelectionModeChange = (
    _event: React.MouseEvent<HTMLElement>,
    next: 'dynamic' | 'manual' | null
  ) => {
    if (!next) return;
    onPreferenceChange({
      target: { name: 'selection_mode', value: next },
    } as SelectChangeEvent);
  };

  return (
    <>
      <EditSectionHeader
        first
        title="Generation Limits"
        description="Choose whether Yarba dynamically selects the strongest items and bullets from your full portfolio or enforces fixed per-section caps. You can also switch this inline on the New Resume page."
      />

      <Paper
        variant="outlined"
        sx={{
          p: 2.25,
          mb: 2.5,
          borderRadius: 2,
          bgcolor: 'background.default',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <Typography variant="subtitle2">Resume Selection Mode</Typography>
            {isDynamic && <Chip label="Recommended" size="small" color="primary" />}
          </Box>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
            {isDynamic
              ? 'Dynamic mode lets AI pick the most relevant roles, projects, publications, and bullet points from your entire portfolio to match the job description and target page length.'
              : 'Manual mode enforces the exact per-section item and bullet caps configured below.'}
          </Typography>
        </Box>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={isDynamic ? 'dynamic' : 'manual'}
          onChange={handleSelectionModeChange}
          aria-label="Resume selection mode"
          sx={{ flexShrink: 0 }}
        >
          <ToggleButton value="dynamic">Dynamic (Auto)</ToggleButton>
          <ToggleButton value="manual">Manual Limits</ToggleButton>
        </ToggleButtonGroup>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' },
          gap: 2,
          mb: 4,
        }}
      >
        {visibleLimitGroups.map((group) => (
          <Paper
            key={group.title}
            variant="outlined"
            sx={{ p: 2.25, borderRadius: 2, bgcolor: 'background.default' }}
          >
            <Typography variant="subtitle2" sx={{ mb: 0.25 }}>
              {group.title}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
              {group.description}
            </Typography>
            <Grid container spacing={1.5}>
              {group.fields.map((field) => (
                <Grid size={{ xs: 12, sm: group.fields.length === 3 ? 4 : 6 }} key={field.name}>
                  <TextField
                    fullWidth
                    size="small"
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
          </Paper>
        ))}
      </Box>

      <EditSectionHeader
        title="Templates & Appearance"
        description="Pre-selected Typst templates and workspace color theme."
      />

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {TEMPLATE_SELECTS.map((field) => (
          <Grid size={{ xs: 12, sm: 4 }} key={field.name}>
            <FormControl fullWidth size="small">
              <InputLabel id={`${field.name}-label`}>{field.label}</InputLabel>
              <Select
                labelId={`${field.name}-label`}
                name={field.name}
                value={preferences[field.name]}
                label={field.label}
                onChange={onPreferenceChange}
              >
                {field.options.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText>{field.helperText}</FormHelperText>
            </FormControl>
          </Grid>
        ))}

        <Grid size={{ xs: 12, sm: 4 }}>
          <FormControl fullWidth size="small">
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
            <FormHelperText>Warm ivory paper (Default/Light) or obsidian Dark mode.</FormHelperText>
          </FormControl>
        </Grid>
      </Grid>

      <EditSectionHeader
        title="Feature Preferences"
        description="Toggles for app behavior and job-description checks."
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
    </>
  );
};
