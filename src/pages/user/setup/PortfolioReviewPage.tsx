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
import { PortfolioImportReview } from '../../../components/portfolio/PortfolioImportReview';
import {
  SetupStepHeader,
  setupActionBarSx,
  setupPageContainerSx,
} from '../../../components/user/setup/SetupStepHeader';
import { useAuth } from '../../../contexts/AuthContext';
import { createPortfolioFromParsedData } from '../../../services/portfolioService';
import { normalizeClientSections, type ParsedPortfolioData } from '../../../types/portfolio';
import { extractApiErrorMessage } from '../../../utils/apiErrors';
import {
  clearParsedPortfolioDraft,
  readParsedPortfolioDraft,
} from '../../../utils/onboardingDraft';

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
      if (parsed && Array.isArray(parsed.sections)) {
        setParsedData({ sections: normalizeClientSections(parsed.sections) });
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

  const sectionNames = parsedData.sections.map((section) => section.title).join(', ');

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
          description="Check the sections Yarba discovered before completing setup. You can add, rename, reorder, or edit every section later from Portfolio."
        />

        <Alert severity="success" sx={{ mb: 3 }}>
          Discovered {parsedData.sections.length}{' '}
          {parsedData.sections.length === 1 ? 'section' : 'sections'}
          {sectionNames ? `: ${sectionNames}.` : '.'}
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Divider sx={{ mb: 4 }} />

        <PortfolioImportReview
          sections={parsedData.sections}
          onChange={(sections) => setParsedData({ ...parsedData, sections })}
        />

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
