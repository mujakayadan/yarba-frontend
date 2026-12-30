import {
  Add as AddIcon,
  ArrowDownward as ArrowDownIcon,
  ArrowUpward as ArrowUpIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { useState } from 'react';
import {
  createEmptyEntry,
  createEmptySection,
  normalizeClientSections,
  type PortfolioSection,
  type SectionEntry,
  type SectionLayout,
  type TagGroup,
} from '../../types/portfolio';

import { bulletHint, bulletLines, splitBullet } from './bulletGuidance';

const LAYOUT_LABELS: Record<SectionLayout, string> = {
  summary: 'Summary (Paragraph)',
  grouped_tags: 'Grouped Tags (Skills / Languages)',
  timeline: 'Timeline (Experience / Education)',
  bullets: 'Compact List (Projects / Certifications / Awards)',
};

const QUICK_PRESETS: ReadonlyArray<{ title: string; layout: SectionLayout }> = [
  { title: 'Career Summary', layout: 'summary' },
  { title: 'Skills', layout: 'grouped_tags' },
  { title: 'Work Experience', layout: 'timeline' },
  { title: 'Education', layout: 'timeline' },
  { title: 'Projects', layout: 'bullets' },
  { title: 'Certifications', layout: 'bullets' },
  { title: 'Languages', layout: 'grouped_tags' },
  { title: 'Volunteer Work', layout: 'timeline' },
];

const TagAddRow: React.FC<{
  label: string;
  buttonLabel?: string;
  education?: boolean;
  onSplit?: (lines: string[]) => void;
  onAdd: (value: string) => void;
}> = ({ label, buttonLabel = 'Add', onAdd, education, onSplit }) => {
  const [draft, setDraft] = useState('');

  const bullet = Boolean(onSplit);
  const lines = bullet ? bulletLines(draft) : [];
  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
      <TextField
        size="small"
        fullWidth
        label={label}
        multiline={bullet}
        maxRows={bullet ? 8 : undefined}
        helperText={bullet && !education && bulletHint(draft)}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            commit();
          }
        }}
      />
      <Stack spacing={0.5} sx={{ flexShrink: 0 }}>
        <Button variant="outlined" onClick={commit} disabled={!draft.trim()}>
          {lines.length > 1 ? 'Add as one' : buttonLabel}
        </Button>
        {lines.length > 1 && onSplit && (
          <Button
            size="small"
            onClick={() => {
              onSplit(lines);
              setDraft('');
            }}
          >
            Add {lines.length} {education ? 'courses' : 'bullets'}
          </Button>
        )}
      </Stack>
    </Box>
  );
};

const GroupedTagsEditor: React.FC<{
  groups: TagGroup[];
  onChange: (next: TagGroup[]) => void;
}> = ({ groups, onChange }) => {
  const updateGroup = (idx: number, patch: Partial<TagGroup>) => {
    onChange(groups.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  };

  return (
    <Stack spacing={2}>
      {groups.map((group, idx) => (
        <Paper key={`group-${idx}`} variant="outlined" sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1.5 }}>
            <TextField
              size="small"
              fullWidth
              label="Category / Group Name"
              placeholder="e.g., Computer, Work Skills, Languages, Clinical Tools"
              value={group.label}
              onChange={(e) => updateGroup(idx, { label: e.target.value })}
            />
            <IconButton
              size="small"
              color="error"
              aria-label={`Remove group ${idx + 1}`}
              onClick={() => onChange(groups.filter((_, i) => i !== idx))}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1 }}>
            {group.tags.map((tag, tIdx) => (
              <Chip
                key={`${tag}-${tIdx}`}
                label={tag}
                size="small"
                onDelete={() => updateGroup(idx, { tags: group.tags.filter((_, i) => i !== tIdx) })}
              />
            ))}
          </Box>
          <TagAddRow
            label="Add item"
            onAdd={(value) => updateGroup(idx, { tags: [...group.tags, value] })}
          />
        </Paper>
      ))}
      <Button
        size="small"
        variant="outlined"
        startIcon={<AddIcon />}
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => onChange([...groups, { label: '', tags: [] }])}
      >
        Add Group
      </Button>
    </Stack>
  );
};

const EntriesEditor: React.FC<{
  layout: 'timeline' | 'bullets';
  entries: SectionEntry[];
  education: boolean;
  onChange: (next: SectionEntry[]) => void;
}> = ({ layout, entries, onChange, education }) => {
  const updateEntry = (idx: number, patch: Partial<SectionEntry>) => {
    onChange(entries.map((entry, i) => (i === idx ? { ...entry, ...patch } : entry)));
  };

  return (
    <Stack spacing={2}>
      {entries.map((entry, idx) => (
        <Paper key={entry.entry_id ?? `entry-${idx}`} variant="outlined" sx={{ p: 2 }}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 1.5,
            }}
          >
            <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
              {entry.title || `Entry #${idx + 1}`}
            </Typography>
            {entry.source_key && (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto', mx: 1 }}>
                {entry.source_key.startsWith('cv:')
                  ? 'Uploaded CV'
                  : entry.source_key.startsWith('transcript:')
                    ? 'Transcript'
                    : entry.source_key}
                {entry.synced_at && ' | ' + new Date(entry.synced_at).toLocaleDateString()}
              </Typography>
            )}
            <IconButton
              size="small"
              color="error"
              aria-label={`Remove entry ${idx + 1}`}
              onClick={() => onChange(entries.filter((_, i) => i !== idx))}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>

          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                size="small"
                fullWidth
                label={layout === 'timeline' ? 'Title / Role / Degree' : 'Title / Name'}
                value={entry.title}
                onChange={(e) => updateEntry(idx, { title: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                size="small"
                fullWidth
                label={layout === 'timeline' ? 'Organization / Institution' : 'Issuer / Publisher'}
                value={entry.subtitle}
                onChange={(e) => updateEntry(idx, { subtitle: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                size="small"
                fullWidth
                label="Date / Period"
                placeholder="e.g., Jan 2022 - Present"
                value={entry.period}
                onChange={(e) => updateEntry(idx, { period: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                size="small"
                fullWidth
                label="Location"
                value={entry.location}
                onChange={(e) => updateEntry(idx, { location: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                size="small"
                fullWidth
                label="Meta / Badge"
                placeholder="e.g., GPA: 3.90"
                value={entry.meta}
                onChange={(e) => updateEntry(idx, { meta: e.target.value })}
              />
            </Grid>
            {layout === 'bullets' && (
              <Grid size={{ xs: 12 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="Link (optional)"
                  placeholder="https://..."
                  value={entry.url ?? ''}
                  onChange={(e) => updateEntry(idx, { url: e.target.value || null })}
                />
              </Grid>
            )}
            <Grid size={{ xs: 12 }}>
              <TextField
                size="small"
                fullWidth
                multiline
                minRows={1}
                label="Description (optional)"
                value={entry.description}
                onChange={(e) => updateEntry(idx, { description: e.target.value })}
              />
            </Grid>
          </Grid>

          <Box sx={{ mt: 1.5 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Bullets / Courses / Details
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {education
                ? 'Enter one course per line. Keep the course code and title together.'
                : 'Use one achievement per bullet. Start with what you did, then give the result. For example, “Automated checks and cut review time from two hours to 30 minutes.” Use only numbers you can verify.'}{' '}
              Use Shift+Enter to separate lines before splitting.
            </Typography>
            <Stack spacing={1} sx={{ mt: 0.75 }}>
              {entry.bullets.map((bullet, bIdx) => {
                const lines = bulletLines(bullet);
                return (
                  <Box
                    key={entry.bullet_ids?.[bIdx] ?? `b-${bIdx}`}
                    sx={{ display: 'flex', gap: 1, alignItems: 'center' }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <TextField
                        size="small"
                        fullWidth
                        multiline
                        maxRows={8}
                        label={`${education ? 'Course' : 'Bullet'} ${bIdx + 1}`}
                        helperText={
                          !bullet.trim()
                            ? 'Enter a detail or remove this empty row.'
                            : !education && bulletHint(bullet)
                        }
                        value={bullet}
                        onChange={(e) =>
                          updateEntry(idx, {
                            bullets: entry.bullets.map((b, i) => (i === bIdx ? e.target.value : b)),
                          })
                        }
                      />
                      {lines.length > 1 && (
                        <Button
                          size="small"
                          onClick={() => updateEntry(idx, splitBullet(entry, bIdx, lines))}
                        >
                          Split into {lines.length} rows
                        </Button>
                      )}
                    </Box>
                    <IconButton
                      size="small"
                      color="error"
                      aria-label={`Remove bullet ${bIdx + 1}`}
                      onClick={() =>
                        updateEntry(idx, {
                          bullet_ids: entry.bullet_ids?.filter((_, i) => i !== bIdx),
                          bullets: entry.bullets.filter((_, i) => i !== bIdx),
                        })
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                );
              })}
            </Stack>
            <TagAddRow
              education={education}
              onSplit={(lines) => updateEntry(idx, { bullets: [...entry.bullets, ...lines] })}
              label="Add bullet or course"
              onAdd={(value) => updateEntry(idx, { bullets: [...entry.bullets, value] })}
            />
          </Box>
        </Paper>
      ))}
      <Button
        size="small"
        variant="outlined"
        startIcon={<AddIcon />}
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => onChange([...entries, createEmptyEntry()])}
      >
        Add Entry
      </Button>
    </Stack>
  );
};

export interface SectionsEditorProps {
  sections: PortfolioSection[];
  onChange: (next: PortfolioSection[]) => void;
}

export const SectionsEditor: React.FC<SectionsEditorProps> = ({ sections, onChange }) => {
  const [newTitle, setNewTitle] = useState('');
  const [newLayout, setNewLayout] = useState<SectionLayout>('timeline');

  const updateSection = (idx: number, patch: Partial<PortfolioSection>) => {
    onChange(
      normalizeClientSections(
        sections.map((section, i) => (i === idx ? { ...section, ...patch } : section))
      )
    );
  };

  const moveSection = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChange(normalizeClientSections(copy));
  };

  const removeSection = (idx: number) => {
    onChange(normalizeClientSections(sections.filter((_, i) => i !== idx)));
  };

  const addSection = (title: string, layout: SectionLayout) => {
    const cleaned = title.trim();
    if (!cleaned) return;
    onChange(
      normalizeClientSections([...sections, createEmptySection(cleaned, layout, sections.length)])
    );
  };

  return (
    <Stack spacing={3}>
      {sections.map((section, idx) => (
        <Paper key={section.id} variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.5,
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
            }}
          >
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flex: '1 1 280px' }}>
              <TextField
                size="small"
                label="Section Title"
                value={section.title}
                onChange={(e) => updateSection(idx, { title: e.target.value })}
                sx={{ minWidth: 200, flexGrow: 1 }}
              />
              <Chip label={LAYOUT_LABELS[section.layout].split(' ')[0]} size="small" />
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={section.enabled !== false}
                    onChange={(e) => updateSection(idx, { enabled: e.target.checked })}
                  />
                }
                label="Visible"
                sx={{ mr: 0.5 }}
              />
              <IconButton
                size="small"
                aria-label={`Move ${section.title} up`}
                disabled={idx === 0}
                onClick={() => moveSection(idx, -1)}
              >
                <ArrowUpIcon fontSize="small" />
              </IconButton>
              <IconButton
                size="small"
                aria-label={`Move ${section.title} down`}
                disabled={idx === sections.length - 1}
                onClick={() => moveSection(idx, 1)}
              >
                <ArrowDownIcon fontSize="small" />
              </IconButton>
              <IconButton
                size="small"
                color="error"
                aria-label={`Delete ${section.title}`}
                onClick={() => removeSection(idx)}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {section.layout === 'summary' && (
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Summary Text"
              value={section.text}
              onChange={(e) => updateSection(idx, { text: e.target.value })}
            />
          )}

          {section.layout === 'grouped_tags' && (
            <GroupedTagsEditor
              groups={section.groups}
              onChange={(groups) => updateSection(idx, { groups })}
            />
          )}

          {(section.layout === 'timeline' || section.layout === 'bullets') && (
            <EntriesEditor
              layout={section.layout}
              education={/education|coursework|academic|degrees/i.test(section.title)}
              entries={section.entries}
              onChange={(entries) => updateSection(idx, { entries })}
            />
          )}
        </Paper>
      ))}

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: 'background.default' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }} gutterBottom>
          Add a Section
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
          {QUICK_PRESETS.map((preset) => (
            <Chip
              key={preset.title}
              icon={<AddIcon />}
              label={preset.title}
              variant="outlined"
              clickable
              onClick={() => addSection(preset.title, preset.layout)}
            />
          ))}
        </Box>
        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 5 }}>
            <TextField
              size="small"
              fullWidth
              label="Custom Section Title"
              placeholder="e.g., Clinical Rotations, Exhibitions, Teaching"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 5 }}>
            <FormControl size="small" fullWidth>
              <InputLabel id="new-section-layout-label">Layout</InputLabel>
              <Select
                labelId="new-section-layout-label"
                label="Layout"
                value={newLayout}
                onChange={(e) => setNewLayout(e.target.value as SectionLayout)}
              >
                {Object.entries(LAYOUT_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 2 }}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<AddIcon />}
              disabled={!newTitle.trim()}
              onClick={() => {
                addSection(newTitle, newLayout);
                setNewTitle('');
              }}
            >
              Add
            </Button>
          </Grid>
        </Grid>
      </Paper>
    </Stack>
  );
};
