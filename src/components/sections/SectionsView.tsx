import {
  FormatListBulleted as BulletsIcon,
  ExpandMore as ExpandMoreIcon,
  Subject as SummaryIcon,
  Label as TagsIcon,
  WorkHistory as TimelineIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  CardContent,
  Chip,
  Link,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import type { PortfolioSection, SectionLayout } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/openUrl';

const TAG_COLORS = ['primary', 'secondary', 'info', 'success', 'warning'] as const;

const layoutIcon = (layout: SectionLayout) => {
  switch (layout) {
    case 'summary':
      return <SummaryIcon fontSize="small" color="primary" />;
    case 'grouped_tags':
      return <TagsIcon fontSize="small" color="primary" />;
    case 'timeline':
      return <TimelineIcon fontSize="small" color="primary" />;
    case 'bullets':
      return <BulletsIcon fontSize="small" color="primary" />;
  }
};

const SectionBody: React.FC<{ section: PortfolioSection }> = ({ section }) => {
  if (section.layout === 'summary') {
    if (!section.text.trim()) {
      return (
        <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
          No summary added yet.
        </Typography>
      );
    }
    return (
      <Typography variant="body1" sx={{ whiteSpace: 'pre-line' }}>
        {section.text}
      </Typography>
    );
  }

  if (section.layout === 'grouped_tags') {
    const groups = section.groups.filter((g) => g.label.trim() || g.tags.length > 0);
    if (groups.length === 0) {
      return (
        <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
          No items added yet.
        </Typography>
      );
    }
    return (
      <Grid container spacing={2}>
        {groups.map((group, idx) => {
          const color = TAG_COLORS[idx % TAG_COLORS.length];
          return (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={`${section.id}-grp-${group.label}-${idx}`}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    {group.label || 'Group'}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {group.tags.map((tag, tIdx) => (
                      <Chip
                        key={`${tag}-${tIdx}`}
                        label={tag}
                        size="small"
                        color={color}
                        variant="outlined"
                      />
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    );
  }

  const entries = section.entries.filter(
    (entry) =>
      entry.title.trim() ||
      entry.subtitle.trim() ||
      entry.description.trim() ||
      entry.bullets.length > 0
  );
  if (entries.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
        No entries added yet.
      </Typography>
    );
  }

  return (
    <Stack spacing={2}>
      {entries.map((entry, idx) => {
        const safeUrl = entry.url ? safeExternalHref(entry.url) : undefined;
        const metaParts = [entry.period, entry.location].filter(Boolean);
        return (
          <Paper key={`${section.id}-entry-${entry.title}-${idx}`} variant="outlined" sx={{ p: 2 }}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'flex-start' },
                gap: 1,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 600 }}>
                  {safeUrl ? (
                    <Link href={safeUrl} target="_blank" rel="noopener noreferrer">
                      {entry.title || safeUrl}
                    </Link>
                  ) : (
                    entry.title
                  )}
                </Typography>
                {entry.subtitle && <Typography variant="body2">{entry.subtitle}</Typography>}
                {metaParts.length > 0 && (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {metaParts.join(' • ')}
                  </Typography>
                )}
              </Box>
              {entry.meta && (
                <Chip
                  label={entry.meta}
                  size="small"
                  color="primary"
                  variant="outlined"
                  sx={{ alignSelf: 'flex-start' }}
                />
              )}
            </Box>

            {entry.description && (
              <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                {entry.description}
              </Typography>
            )}

            {entry.bullets.length > 0 && (
              <List dense sx={{ pl: 2, mt: 0.75 }}>
                {entry.bullets.map((bullet, bIdx) => (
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

export interface SectionsViewProps {
  sections: PortfolioSection[];
  variant?: 'cards' | 'accordions';
  showDisabled?: boolean;
  emptyMessage?: string;
}

export const SectionsView: React.FC<SectionsViewProps> = ({
  sections,
  variant = 'cards',
  showDisabled = false,
  emptyMessage = 'No sections added yet.',
}) => {
  const ordered = [...sections]
    .sort((a, b) => a.order - b.order)
    .filter((section) => showDisabled || section.enabled !== false);

  if (ordered.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
        {emptyMessage}
      </Typography>
    );
  }

  if (variant === 'accordions') {
    return (
      <Stack spacing={1.5}>
        {ordered.map((section, idx) => (
          <Accordion key={section.id} defaultExpanded={idx < 2} variant="outlined">
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {layoutIcon(section.layout)}
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {section.title}
                </Typography>
                {section.enabled === false && <Chip label="Hidden" size="small" />}
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <SectionBody section={section} />
            </AccordionDetails>
          </Accordion>
        ))}
      </Stack>
    );
  }

  return (
    <Stack spacing={2.5}>
      {ordered.map((section) => (
        <Paper key={section.id} variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            {layoutIcon(section.layout)}
            <Typography variant="h6">{section.title}</Typography>
            {section.enabled === false && <Chip label="Hidden" size="small" />}
          </Box>
          <SectionBody section={section} />
        </Paper>
      ))}
    </Stack>
  );
};
