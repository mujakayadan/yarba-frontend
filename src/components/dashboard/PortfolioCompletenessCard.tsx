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

export interface PortfolioSectionCheck {
  key: 'summary' | 'skills' | 'work_experience' | 'education' | 'projects';
  label: string;
  weight: number;
  complete: boolean;
  tabIndex: number;
  path: string;
}

export interface PortfolioCompletenessResult {
  percentage: number;
  isComplete: boolean;
  sections: PortfolioSectionCheck[];
}

export const computePortfolioCompleteness = (
  portfolio: Portfolio | null | undefined,
  hasError = false
): PortfolioCompletenessResult => {
  const validPortfolio = !hasError && portfolio ? portfolio : null;
  const basePath = validPortfolio ? '/portfolio/edit' : '/portfolio/create';

  const sections: PortfolioSectionCheck[] = [
    {
      key: 'summary',
      label: 'Summary',
      weight: 20,
      complete: Boolean(validPortfolio?.career_summary?.default_summary?.trim()),
      tabIndex: 0,
      path: validPortfolio ? `${basePath}?tab=0` : basePath,
    },
    {
      key: 'skills',
      label: 'Skills',
      weight: 20,
      complete: Boolean(validPortfolio?.skills?.some((cat) => cat.skills.length > 0)),
      tabIndex: 1,
      path: validPortfolio ? `${basePath}?tab=1` : basePath,
    },
    {
      key: 'work_experience',
      label: 'Work Experience',
      weight: 20,
      complete: Boolean(
        validPortfolio?.work_experience && validPortfolio.work_experience.length > 0
      ),
      tabIndex: 2,
      path: validPortfolio ? `${basePath}?tab=2` : basePath,
    },
    {
      key: 'education',
      label: 'Education',
      weight: 20,
      complete: Boolean(validPortfolio?.education && validPortfolio.education.length > 0),
      tabIndex: 3,
      path: validPortfolio ? `${basePath}?tab=3` : basePath,
    },
    {
      key: 'projects',
      label: 'Projects',
      weight: 20,
      complete: Boolean(validPortfolio?.projects && validPortfolio.projects.length > 0),
      tabIndex: 4,
      path: validPortfolio ? `${basePath}?tab=4` : basePath,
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
        bgcolor: completeness.isComplete ? 'success.50' : 'background.paper',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <PersonIcon
            color={loading ? 'disabled' : completeness.isComplete ? 'success' : 'warning'}
          />
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Portfolio Completeness
          </Typography>
        </Stack>
        {loading ? (
          <CircularProgress size={20} />
        ) : (
          <Typography
            variant="h6"
            color={completeness.isComplete ? 'success.main' : 'warning.main'}
            sx={{ fontWeight: 700 }}
          >
            {completeness.percentage}%
          </Typography>
        )}
      </Box>

      <LinearProgress
        aria-label="Portfolio completeness"
        variant="determinate"
        value={completeness.percentage}
        color={completeness.isComplete ? 'success' : 'warning'}
        sx={{ mb: 1.5, height: 6, borderRadius: 1 }}
      />

      <Stack spacing={0.5} sx={{ flex: 1 }}>
        {completeness.sections.map((section) => (
          <Box
            key={section.key}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              minHeight: 32,
            }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
              {section.complete ? (
                <CompleteIcon color="success" fontSize="small" aria-label="Complete" />
              ) : (
                <IncompleteIcon color="disabled" fontSize="small" aria-label="Incomplete" />
              )}
              <Typography variant="body2" noWrap>
                {section.label}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {section.weight}%
              </Typography>
            </Stack>
            {!section.complete && (
              <Button
                size="small"
                variant="text"
                onClick={() => onNavigate(section.path)}
                aria-label={`Add ${section.label}`}
                sx={{ minWidth: 'auto', px: 1 }}
              >
                Add
              </Button>
            )}
          </Box>
        ))}
      </Stack>

      <Button
        variant="outlined"
        sx={{ mt: 1.5 }}
        onClick={() => onNavigate(portfolio ? '/portfolio' : '/portfolio/create')}
        disabled={loading}
      >
        {completeness.isComplete ? 'View Portfolio' : 'Open Portfolio'}
      </Button>
    </Paper>
  );
};
