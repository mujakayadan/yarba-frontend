import {
  CheckCircle as CompleteIcon,
  RadioButtonUnchecked as IncompleteIcon,
  Person as PersonIcon,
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
      elevation={3}
      sx={{
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        width: { xs: '100%', sm: '33%' },
        minWidth: { xs: 0, sm: 220 },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
        <PersonIcon color="primary" sx={{ mr: 1 }} />
        <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>
          Portfolio
        </Typography>
        {!loading && (
          <Typography variant="body2" color="primary" sx={{ fontWeight: 700 }}>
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
            sx={{ height: 8, borderRadius: 4, mb: 1.5 }}
          />
          <Stack spacing={0.5} sx={{ mb: 1.5 }}>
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
                    <CompleteIcon color="success" sx={{ fontSize: 16 }} />
                  ) : (
                    <IncompleteIcon color="disabled" sx={{ fontSize: 16 }} />
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      color: section.complete ? 'text.primary' : 'text.secondary',
                      textDecoration: section.complete ? 'none' : 'none',
                    }}
                  >
                    {section.label}
                  </Typography>
                </Box>
                {!section.complete && (
                  <Button
                    size="small"
                    sx={{ minWidth: 'auto', px: 0.75, py: 0, fontSize: '0.7rem' }}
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

      <Box sx={{ mt: 'auto', pt: 1 }}>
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
