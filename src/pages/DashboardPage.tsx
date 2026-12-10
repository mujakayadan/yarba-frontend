import {
  Add as AddIcon,
  Mail as CoverLetterIcon,
  Person as PersonIcon,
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
import { useAuth } from '../contexts/AuthContext';
import { useCoverLetters } from '../hooks/useCoverLetters';
import { useUserPortfolio } from '../hooks/usePortfolio';
import { useResumes, useResumesForSelection } from '../hooks/useResumes';
import { useUserProfile } from '../hooks/useUserProfile';
import type { CoverLetter, Resume } from '../types/models';

// Define a unified type for recent items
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

  const portfolioComplete = useMemo(() => {
    if (portfolioError || !portfolio) {
      return false;
    }
    const hasCareerSummary = Boolean(portfolio.career_summary?.default_summary);
    const hasSkills = portfolio.skills && portfolio.skills.length > 0;
    return Boolean(hasCareerSummary && hasSkills);
  }, [portfolio, portfolioError]);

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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleCreateResume = (event: React.MouseEvent) => {
    event.stopPropagation();
    navigate('/resumes/new');
  };

  const handleCreateCoverLetter = (event: React.MouseEvent) => {
    event.stopPropagation();
    navigate('/cover-letters/new');
  };

  const handleViewResumes = () => {
    navigate('/resumes');
  };

  const handleViewCoverLetters = () => {
    navigate('/cover-letters');
  };

  const handleEditPortfolio = () => {
    navigate('/portfolio');
  };

  const gettingStartedItems = [
    {
      label: 'Complete your portfolio',
      description: 'Add skills and experience so AI can tailor documents accurately.',
      complete: portfolioComplete,
      action: 'Open portfolio',
      path: portfolio ? '/portfolio' : '/portfolio/create',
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

  return (
    <Box sx={{ px: { xs: 2.5, sm: 3 }, pt: 2, pb: 3 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          mb: 2,
          mt: 1,
        }}
      >
        <Typography
          variant="h4"
          sx={{
            textAlign: 'center',
            fontWeight: 'normal',
            fontSize: { xs: '1.5rem', sm: '2.125rem' },
            overflowWrap: 'anywhere',
            px: 1,
          }}
        >
          <Box component="span" sx={{ color: 'primary.main' }}>
            Welcome,
          </Box>
          <Box
            component="span"
            sx={{
              color: 'accent.main',
              ml: 1,
              fontWeight: 'bold',
            }}
          >
            {profile?.personal_information?.full_name ||
              user?.username?.replace(/_[0-9]+$/, '').replace(/_/g, ' ') ||
              'User'}
            !
          </Box>
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 4 }}>
          {error}
        </Alert>
      )}

      {showGettingStarted && (
        <GettingStartedCard items={gettingStartedItems} onNavigate={navigate} />
      )}

      {/* Document Summary */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={3}
        sx={{
          alignItems: 'stretch',
          mb: 6,
        }}
      >
        {/* Resume Card */}
        <Paper
          elevation={3}
          sx={{
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            flexGrow: 1,
            width: { xs: '100%', sm: '33%' },
            cursor: 'pointer',
          }}
          onClick={handleViewResumes}
        >
          <ResumeIcon fontSize="large" color="primary" sx={{ mb: 1 }} />
          {loading ? (
            <CircularProgress size={30} sx={{ my: 1 }} />
          ) : (
            <Typography variant="h5">{resumeCount}</Typography>
          )}
          <Typography variant="subtitle1">Resumes</Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            sx={{ mt: 2 }}
            onClick={handleCreateResume}
            disabled={loading}
          >
            Create Resume
          </Button>
        </Paper>

        {/* Cover Letter Card */}
        <Paper
          elevation={3}
          sx={{
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            flexGrow: 1,
            width: { xs: '100%', sm: '33%' },
            cursor: 'pointer',
          }}
          onClick={handleViewCoverLetters}
        >
          <CoverLetterIcon fontSize="large" color="primary" sx={{ mb: 1 }} />
          {loading ? (
            <CircularProgress size={30} sx={{ my: 1 }} />
          ) : (
            <Typography variant="h5">{coverLetterCount}</Typography>
          )}
          <Typography variant="subtitle1">Cover Letters</Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            sx={{ mt: 2 }}
            onClick={handleCreateCoverLetter}
            disabled={loading}
          >
            Create Cover Letter
          </Button>
        </Paper>

        {/* Portfolio Card */}
        <Paper
          elevation={3}
          sx={{
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            flexGrow: 1,
            width: { xs: '100%', sm: '33%' },
            bgcolor: portfolioComplete ? 'success.50' : 'warning.50',
          }}
        >
          <PersonIcon
            fontSize="large"
            color={loading ? 'disabled' : portfolioComplete ? 'success' : 'warning'}
            sx={{ mb: 1 }}
          />
          {loading ? (
            <CircularProgress size={30} sx={{ my: 1 }} />
          ) : (
            <Typography variant="h5">{portfolioComplete ? 'Complete' : 'Incomplete'}</Typography>
          )}
          <Typography variant="subtitle1">Portfolio Status</Typography>
          <Button
            variant="outlined"
            sx={{ mt: 2 }}
            onClick={handleEditPortfolio}
            disabled={loading}
          >
            {portfolioComplete ? 'View Portfolio' : 'Complete Portfolio'}
          </Button>
        </Paper>
      </Stack>

      {/* Recent Activity */}
      <Typography variant="h5" gutterBottom sx={{ mb: 2 }}>
        Recent Activity
      </Typography>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: 2,
              mb: 2,
            }}
          >
            {recentItems.map((item) => (
              <Card key={item.id} sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" component="div" noWrap>
                    {item.title}
                  </Typography>
                  <Typography
                    sx={{
                      color: 'text.secondary',
                      mb: 1.5,
                    }}
                  >
                    {item.type === 'resume' ? 'Resume' : 'Cover Letter'}
                  </Typography>
                  <Typography variant="body2">Last modified: {formatDate(item.date)}</Typography>
                </CardContent>
                <Divider />
                <CardActions>
                  <Button size="small" onClick={() => navigate(`/${item.type}s/${item.id}`)}>
                    View
                  </Button>
                  <Button size="small" onClick={() => navigate(`/${item.type}s/${item.id}/edit`)}>
                    Edit
                  </Button>
                </CardActions>
              </Card>
            ))}
          </Box>

          {recentItems.length === 0 && (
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
