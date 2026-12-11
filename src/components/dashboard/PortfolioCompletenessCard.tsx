import {
  CheckCircle as CompleteIcon,
  RadioButtonUnchecked as IncompleteIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import type React from 'react';
import { MONO_FONT_FAMILY } from '../../theme/fonts';
import type { Portfolio } from '../../types/models';
import type { PortfolioSection } from '../../types/portfolio';

export interface PortfolioSectionCheck {
  key: 'summary' | 'grouped_tags' | 'timeline' | 'additional';
  label: string;
  weight: number;
  complete: boolean;
  path: string;
}

export interface PortfolioCompletenessResult {
  percentage: number;
  isComplete: boolean;
  sections: PortfolioSectionCheck[];
}

const sectionHasContent = (section: PortfolioSection): boolean => {
  if (section.enabled === false) return false;
  if (section.layout === 'summary') return Boolean(section.text?.trim());
  if (section.layout === 'grouped_tags') {
    return (section.groups ?? []).some((g) => (g.tags ?? []).length > 0);
  }
  return (section.entries ?? []).some(
    (entry) =>
      Boolean(entry.title?.trim()) ||
      Boolean(entry.subtitle?.trim()) ||
      Boolean(entry.description?.trim()) ||
      (entry.bullets ?? []).length > 0
  );
};

export const computePortfolioCompleteness = (
  portfolio: Portfolio | null | undefined,
  hasError = false
): PortfolioCompletenessResult => {
  const validPortfolio = !hasError && portfolio ? portfolio : null;
  const basePath = validPortfolio ? '/portfolio/edit' : '/portfolio/create';
  const populated = (validPortfolio?.sections ?? []).filter(sectionHasContent);

  const hasSummary = populated.some((s) => s.layout === 'summary');
  const hasGroupedTags = populated.some((s) => s.layout === 'grouped_tags');
  const hasTimeline = populated.some((s) => s.layout === 'timeline');
  const hasMultipleSections = populated.length >= 3;

  const sections: PortfolioSectionCheck[] = [
    {
      key: 'summary',
      label: 'Summary / Profile',
      weight: 25,
      complete: hasSummary,
      path: basePath,
    },
    {
      key: 'grouped_tags',
      label: 'Skills / Competencies',
      weight: 25,
      complete: hasGroupedTags,
      path: basePath,
    },
    {
      key: 'timeline',
      label: 'Experience / Education',
      weight: 25,
      complete: hasTimeline,
      path: basePath,
    },
    {
      key: 'additional',
      label: '3+ Active Sections',
      weight: 25,
      complete: hasMultipleSections,
      path: basePath,
    },
  ];

  const percentage = sections.reduce(
    (sum, section) => (section.complete ? sum + section.weight : sum),
    0
  );

  return {
    percentage,
    isComplete: percentage === 100,
    sections,
  };
};

interface PortfolioCompletenessCardProps {
  portfolio: Portfolio | null | undefined;
  loading?: boolean;
  hasError?: boolean;
  onNavigate: (path: string) => void;
}

export const PortfolioCompletenessCard: React.FC<PortfolioCompletenessCardProps> = ({
  portfolio,
  loading = false,
  hasError = false,
  onNavigate,
}) => {
  const completeness = computePortfolioCompleteness(portfolio, hasError);

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography
          component="h2"
          sx={{
            fontFamily: MONO_FONT_FAMILY,
            fontSize: '0.75rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'text.secondary',
          }}
        >
          Portfolio
        </Typography>
        {!loading && (
          <Typography
            variant="body2"
            sx={{
              fontFamily: MONO_FONT_FAMILY,
              color: 'accent.main',
              fontWeight: 600,
            }}
          >
            {completeness.percentage}%
          </Typography>
        )}
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <>
          <LinearProgress
            variant="determinate"
            value={completeness.percentage}
            aria-label="Portfolio completeness"
            sx={{ height: 6, mb: 2 }}
          />
          <Stack spacing={0.75} sx={{ mb: 2 }}>
            {completeness.sections.map((section) => (
              <Box
                key={section.key}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                  {section.complete ? (
                    <CompleteIcon color="success" sx={{ fontSize: 15 }} />
                  ) : (
                    <IncompleteIcon color="disabled" sx={{ fontSize: 15 }} />
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      color: section.complete ? 'text.primary' : 'text.secondary',
                    }}
                  >
                    {section.label}
                  </Typography>
                </Box>
                {!section.complete && (
                  <Button
                    size="small"
                    sx={{ minWidth: 'auto', px: 0.75, py: 0, fontSize: '0.72rem' }}
                    onClick={() => onNavigate(section.path)}
                  >
                    Add
                  </Button>
                )}
              </Box>
            ))}
          </Stack>
        </>
      )}

      <Box sx={{ mt: 'auto', pt: 0.5 }}>
        <Button
          size="small"
          variant="outlined"
          fullWidth
          onClick={() => onNavigate(portfolio && !hasError ? '/portfolio' : '/portfolio/create')}
        >
          {portfolio && !hasError ? 'View Portfolio' : 'Create Portfolio'}
        </Button>
      </Box>
    </Paper>
  );
};
