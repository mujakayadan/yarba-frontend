import {
  Add as AddIcon,
  ArrowForward as ArrowForwardIcon,
  Mail as CoverLetterIcon,
  Description as ResumeIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { GettingStartedCard } from '../components/dashboard/GettingStartedCard';
import {
  computePortfolioCompleteness,
  PortfolioCompletenessCard,
} from '../components/dashboard/PortfolioCompletenessCard';
import { useAuth } from '../contexts/AuthContext';
import { useCoverLetters } from '../hooks/useCoverLetters';
import { useUserPortfolio } from '../hooks/usePortfolio';
import { useResumes, useResumesForSelection } from '../hooks/useResumes';
import { useUserProfile } from '../hooks/useUserProfile';
import { MONO_FONT_FAMILY, SERIF_FONT_FAMILY } from '../theme/fonts';
import type { CoverLetter, Resume } from '../types/models';
import { formatDate } from '../utils/date';

interface RecentItem {
  id: string;
  title: string;
  type: 'resume' | 'cover-letter';
  date: string;
}

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const { data: profile } = useUserProfile();
  const { data: portfolio, isError: portfolioError } = useUserPortfolio();
  const {
    data: resumesData,
    isLoading: resumesLoading,
    isError: resumesError,
  } = useResumes({ skip: 0, limit: 10, sort_by: 'updated_desc' });
  const { data: resumesSelectionData } = useResumesForSelection();
  const {
    data: coverLettersData,
    isLoading: coverLettersLoading,
    isError: coverLettersError,
  } = useCoverLetters({ skip: 0, limit: 3, sort_by: 'updated_desc' });

  const loading = resumesLoading || coverLettersLoading;

  useEffect(() => {
    if (resumesError || coverLettersError) {
      setError('Failed to load dashboard data. Please try again later.');
    }
  }, [resumesError, coverLettersError]);

  const resumeTitles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const resume of resumesSelectionData?.resumes ?? []) {
      map[resume.id] = resume.resume_name;
    }
    for (const resume of resumesData?.items ?? []) {
      map[resume.id] = resume.title;
    }
    return map;
  }, [resumesSelectionData?.resumes, resumesData?.items]);

  const resumeCount = resumesData?.total ?? 0;
  const coverLetterCount = coverLettersData?.total ?? 0;

  const portfolioCompleteness = useMemo(
    () => computePortfolioCompleteness(portfolio, portfolioError),
    [portfolio, portfolioError]
  );
  const portfolioComplete = portfolioCompleteness.isComplete;

  const recentItems = useMemo(() => {
    const validResumes: RecentItem[] = (resumesData?.items ?? []).map((resume: Resume) => ({
      id: resume.id,
      title: resume.title,
      type: 'resume' as const,
      date: resume.updated_at || resume.created_at,
    }));

    const validCoverLetters: RecentItem[] = (coverLettersData?.items ?? [])
      .filter((cl: CoverLetter) => resumeTitles[cl.resume_id] !== undefined)
      .map((cl: CoverLetter) => ({
        id: cl.id,
        title: resumeTitles[cl.resume_id],
        type: 'cover-letter' as const,
        date: cl.updated_at || cl.created_at,
      }));

    return [...validResumes, ...validCoverLetters]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [resumesData?.items, coverLettersData?.items, resumeTitles]);

  const handleCreateResume = (event: React.MouseEvent) => {
    event.stopPropagation();
    navigate('/resumes/new');
  };

  const handleCreateCoverLetter = (event: React.MouseEvent) => {
    event.stopPropagation();
    navigate('/cover-letters/new');
  };

  const firstMissingSection = portfolioCompleteness.sections.find((s) => !s.complete);

  const gettingStartedItems = [
    {
      label: 'Complete your portfolio',
      description: `Portfolio is ${portfolioCompleteness.percentage}% complete. Add skills, experience, education, and projects so AI can tailor documents accurately.`,
      complete: portfolioComplete,
      action: firstMissingSection ? `Add ${firstMissingSection.label}` : 'Open portfolio',
      path: firstMissingSection ? firstMissingSection.path : '/portfolio',
    },
    {
      label: 'Review AI & document defaults',
      description: 'Choose the length, templates, and appearance Yarba should use.',
      complete: Boolean(profile?.prompt_preferences && profile?.system_preferences),
      action: 'Review defaults',
      path: '/settings/ai-preferences',
    },
    {
      label: 'Create your first resume',
      description: 'Tailor your portfolio to a specific role.',
      complete: resumeCount > 0,
      action: 'Create resume',
      path: '/resumes/new',
    },
    {
      label: 'Create a cover letter',
      description: 'Use an existing resume to generate a matching letter.',
      complete: coverLetterCount > 0,
      action: 'Create cover letter',
      path: resumeCount > 0 ? '/cover-letters/new' : '/resumes/new',
    },
  ];
  const showGettingStarted = gettingStartedItems.some((item) => !item.complete);

  const displayName =
    profile?.personal_information?.full_name ||
    user?.username?.replace(/_[0-9]+$/, '').replace(/_/g, ' ') ||
    'there';

  return (
    <Box sx={{ pb: 4 }}>
      {/* Editorial Greeting Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'flex-end' },
          justifyContent: 'space-between',
          gap: 2,
          pb: 3,
          mb: 3.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: MONO_FONT_FAMILY,
              fontSize: '0.75rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'text.secondary',
              mb: 0.75,
            }}
          >
            Overview
          </Typography>
          <Typography
            component="h1"
            variant="h2"
            sx={{
              fontSize: { xs: '1.875rem', sm: '2.375rem' },
              overflowWrap: 'anywhere',
            }}
          >
            Welcome,{' '}
            <Box component="span" sx={{ fontStyle: 'italic', color: 'accent.main' }}>
              {displayName}
            </Box>
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Button variant="outlined" onClick={() => navigate('/portfolio')}>
            Portfolio
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreateResume}
            disabled={loading}
          >
            New Resume
          </Button>
        </Stack>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {showGettingStarted && (
        <GettingStartedCard items={gettingStartedItems} onNavigate={navigate} />
      )}

      {/* Workspace Summary Strip */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 2.5,
          mb: 5,
        }}
      >
        <Paper
          variant="outlined"
          onClick={() => navigate('/resumes')}
          sx={{
            p: 3,
            display: 'flex',
            flexDirection: 'column',
            cursor: 'pointer',
            transition: 'border-color 0.16s ease',
            '&:hover': { borderColor: 'text.secondary' },
          }}
        >
          <Box
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
          >
            <Typography
              sx={{
                fontFamily: MONO_FONT_FAMILY,
                fontSize: '0.75rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'text.secondary',
              }}
            >
              Resumes
            </Typography>
            <ResumeIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </Box>
          {loading ? (
            <CircularProgress size={24} sx={{ my: 1 }} />
          ) : (
            <Typography
              sx={{
                fontFamily: SERIF_FONT_FAMILY,
                fontSize: '2.5rem',
                fontWeight: 500,
                lineHeight: 1.1,
                mb: 2.5,
              }}
            >
              {resumeCount}
            </Typography>
          )}
          <Box sx={{ mt: 'auto', display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={handleCreateResume}
              disabled={loading}
            >
              Create Resume
            </Button>
          </Box>
        </Paper>

        <Paper
          variant="outlined"
          onClick={() => navigate('/cover-letters')}
          sx={{
            p: 3,
            display: 'flex',
            flexDirection: 'column',
            cursor: 'pointer',
            transition: 'border-color 0.16s ease',
            '&:hover': { borderColor: 'text.secondary' },
          }}
        >
          <Box
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
          >
            <Typography
              sx={{
                fontFamily: MONO_FONT_FAMILY,
                fontSize: '0.75rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'text.secondary',
              }}
            >
              Cover Letters
            </Typography>
            <CoverLetterIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </Box>
          {loading ? (
            <CircularProgress size={24} sx={{ my: 1 }} />
          ) : (
            <Typography
              sx={{
                fontFamily: SERIF_FONT_FAMILY,
                fontSize: '2.5rem',
                fontWeight: 500,
                lineHeight: 1.1,
                mb: 2.5,
              }}
            >
              {coverLetterCount}
            </Typography>
          )}
          <Box sx={{ mt: 'auto', display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddIcon />}
              onClick={handleCreateCoverLetter}
              disabled={loading}
            >
              Create Cover Letter
            </Button>
          </Box>
        </Paper>

        <PortfolioCompletenessCard
          portfolio={portfolio}
          loading={loading}
          hasError={portfolioError}
          onNavigate={navigate}
        />
      </Box>

      {/* Recent Activity */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          mb: 2.5,
        }}
      >
        <Typography component="h2" variant="h4">
          Recent Activity
        </Typography>
        {recentItems.length > 0 && (
          <Button
            size="small"
            endIcon={<ArrowForwardIcon fontSize="small" />}
            onClick={() => navigate('/resumes')}
            sx={{ color: 'text.secondary' }}
          >
            All resumes
          </Button>
        )}
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Box>
          {recentItems.length > 0 ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, 1fr)',
                  md: 'repeat(3, 1fr)',
                },
                gap: 2.5,
              }}
            >
              {recentItems.map((item) => (
                <Card
                  key={item.id}
                  sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
                >
                  <CardContent sx={{ flexGrow: 1, pb: 1.5 }}>
                    <Typography
                      sx={{
                        fontFamily: MONO_FONT_FAMILY,
                        fontSize: '0.6875rem',
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        color: 'accent.main',
                        mb: 1,
                      }}
                    >
                      {item.type === 'resume' ? 'Resume' : 'Cover Letter'}
                    </Typography>
                    <Typography
                      variant="h6"
                      component="div"
                      noWrap
                      title={item.title}
                      sx={{ mb: 1 }}
                    >
                      {item.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: MONO_FONT_FAMILY,
                        color: 'text.secondary',
                        display: 'block',
                      }}
                    >
                      Updated {formatDate(item.date)}
                    </Typography>
                  </CardContent>
                  <Divider />
                  <CardActions sx={{ px: 2, py: 1 }}>
                    <Button size="small" onClick={() => navigate(`/${item.type}s/${item.id}`)}>
                      View
                    </Button>
                    <Button
                      size="small"
                      sx={{ color: 'text.secondary' }}
                      onClick={() => navigate(`/${item.type}s/${item.id}/edit`)}
                    >
                      Edit
                    </Button>
                  </CardActions>
                </Card>
              ))}
            </Box>
          ) : (
            <EmptyState
              title="No documents yet"
              description="Create a resume for a role first. Once you have one, Yarba can use it to create a matching cover letter."
              primaryAction={
                <Button variant="contained" onClick={() => navigate('/resumes/new')}>
                  Create resume
                </Button>
              }
              secondaryAction={
                <Button variant="outlined" onClick={() => navigate('/portfolio')}>
                  Review portfolio
                </Button>
              }
            />
          )}
        </Box>
      )}
    </Box>
  );
};

export default DashboardPage;
