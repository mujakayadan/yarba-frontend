import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  type CareerSectionItem,
  CareerSectionsView,
} from '../../../components/career/CareerSectionsView';
import {
  SetupStepHeader,
  setupActionBarSx,
  setupPageContainerSx,
} from '../../../components/user/setup/SetupStepHeader';
import { useAuth } from '../../../contexts/AuthContext';
import { createPortfolioFromParsedData } from '../../../services/portfolioService';
import type { ParsedPortfolioData } from '../../../types/portfolio';
import { extractApiErrorMessage } from '../../../utils/apiErrors';
import {
  clearParsedPortfolioDraft,
  readParsedPortfolioDraft,
} from '../../../utils/onboardingDraft';

const normalizeCertificationItems = (
  items?: Array<string | { name?: string; issuer?: string; date?: string }>
) => (items ?? []).map((item) => (typeof item === 'string' ? { name: item } : item));

const PortfolioReviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { updateUserSetupProgress } = useAuth();
  const [parsedData, setParsedData] = useState<ParsedPortfolioData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const parsed = readParsedPortfolioDraft();
      if (parsed) {
        setParsedData(parsed);
      } else {
        setError('No parsed data found. Please upload your document first.');
      }
    } catch {
      setError('Unable to load parsed data. Please try uploading your document again.');
    }
    setLoading(false);
  }, []);

  const handleSavePortfolio = async () => {
    if (!parsedData) return;

    try {
      setSaving(true);
      setError(null);
      await createPortfolioFromParsedData(parsedData);
      clearParsedPortfolioDraft();
      await updateUserSetupProgress({ setup_completed: true });
      navigate('/dashboard');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to save portfolio.'));
      setSaving(false);
    }
  };

  const handleBack = async () => {
    try {
      await updateUserSetupProgress({ current_setup_step: 5 });
    } finally {
      navigate('/user/setup/portfolio-upload');
    }
  };

  if (loading) {
    return (
      <Container
        component="main"
        maxWidth="sm"
        sx={{ textAlign: 'center', mt: 8, px: { xs: 2.5, sm: 3 } }}
      >
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading parsed portfolio data...</Typography>
      </Container>
    );
  }

  if (!parsedData) {
    return (
      <Container component="main" maxWidth="sm" sx={{ p: 3, mt: 8, px: { xs: 2.5, sm: 3 } }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom align="center">
            Portfolio Data Not Found
          </Typography>
          <Alert severity="error" sx={{ my: 2 }}>
            {error || 'No parsed data found. Please upload your document first.'}
          </Alert>
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
            <Button variant="contained" onClick={() => navigate('/user/setup/portfolio-upload')}>
              Return to Upload
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  }

  const normalizedCertifications = normalizeCertificationItems(
    parsedData.certifications as Array<string | { name?: string }> | undefined
  );
  const totalCourses = (parsedData.education ?? []).reduce(
    (sum, edu) => sum + (edu.transcript?.length ?? 0),
    0
  );

  const sections: CareerSectionItem[] = [
    {
      key: 'career_summary',
      title: 'Career Summary',
      data: parsedData.career_summary ?? {},
      defaultExpanded: true,
    },
    { key: 'skills', title: 'Skills', data: parsedData.skills ?? [] },
    {
      key: 'work_experience',
      title: 'Work Experience',
      data: parsedData.work_experience ?? [],
    },
    { key: 'education', title: 'Education', data: parsedData.education ?? [] },
    { key: 'projects', title: 'Projects', data: parsedData.projects ?? [] },
    ...(normalizedCertifications.length > 0
      ? [
          {
            key: 'certifications' as const,
            title: 'Certifications',
            data: normalizedCertifications,
          },
        ]
      : []),
    ...(parsedData.awards && parsedData.awards.length > 0
      ? [{ key: 'awards' as const, title: 'Awards', data: parsedData.awards }]
      : []),
    ...(parsedData.publications && parsedData.publications.length > 0
      ? [
          {
            key: 'publications' as const,
            title: 'Publications',
            data: parsedData.publications,
          },
        ]
      : []),
  ];

  const summaryParts = [
    `${parsedData.work_experience?.length ?? 0} roles`,
    `${parsedData.skills?.length ?? 0} skill categories`,
    `${parsedData.education?.length ?? 0} education entries`,
    ...(totalCourses > 0 ? [`${totalCourses} courses`] : []),
    `${parsedData.projects?.length ?? 0} projects`,
  ];

  return (
    <Container component="main" maxWidth={false} sx={setupPageContainerSx}>
      <Paper
        elevation={3}
        sx={{
          p: { xs: 2, sm: 3, md: 4 },
          width: '100%',
          maxWidth: '900px',
          boxSizing: 'border-box',
        }}
      >
        <SetupStepHeader
          activeStep={1}
          title="Review your portfolio"
          description="Check the information Yarba extracted before completing setup. You can edit every section later from Portfolio."
        />

        <Alert severity="success" sx={{ mb: 3 }}>
          Extracted {summaryParts.join(' • ')}.
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Divider sx={{ mb: 4 }} />

        <CareerSectionsView sections={sections} variant="accordions" sortByDate />

        <Divider sx={{ my: 4 }} />

        <Box sx={setupActionBarSx}>
          <Button variant="outlined" onClick={handleBack} disabled={saving}>
            Back
          </Button>
          <Button
            variant="contained"
            onClick={handleSavePortfolio}
            disabled={saving}
            startIcon={saving ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {saving ? 'Saving...' : 'Complete Setup'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default PortfolioReviewPage;
