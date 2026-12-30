import { Alert, Box, Button, CircularProgress, Container, Divider, Paper } from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DocumentUploadDropzone } from '../../../components/portfolio/DocumentUploadDropzone';
import { PortfolioDocumentTips } from '../../../components/portfolio/PortfolioDocumentTips';
import {
  SetupStepHeader,
  setupActionBarSx,
  setupPageContainerSx,
} from '../../../components/user/setup/SetupStepHeader';
import { useAuth } from '../../../contexts/AuthContext';
import { parsePortfolioDocuments } from '../../../services/portfolioService';
import { extractApiErrorMessage } from '../../../utils/apiErrors';
import { storeParsedPortfolioDraft } from '../../../utils/onboardingDraft';

const PortfolioUploadPage: React.FC = () => {
  const navigate = useNavigate();
  const { updateUserSetupProgress } = useAuth();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const busy = uploading || skipping;
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    try {
      setUploading(true);
      setError(null);

      const parsedData = await parsePortfolioDocuments(selectedFiles);

      storeParsedPortfolioDraft(parsedData);

      await updateUserSetupProgress({ current_setup_step: 6 });
      navigate('/user/setup/portfolio-review');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'We could not read those documents. Please try again.'));
      setUploading(false);
    }
  };

  const handleSkip = async () => {
    try {
      setSkipping(true);
      await updateUserSetupProgress({ setup_completed: true });
      navigate('/dashboard');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to proceed to the dashboard.'));
    } finally {
      setSkipping(false);
    }
  };

  const handleBack = async () => {
    try {
      await updateUserSetupProgress({ current_setup_step: 1 });
      navigate('/user/setup/personal-info');
    } catch {
      navigate('/user/setup/personal-info');
    }
  };

  const readingLabel =
    selectedFiles.length > 1 ? `Reading ${selectedFiles.length} documents…` : 'Reading document…';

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
          title="Build your portfolio"
          description="Upload one or more PDF or DOCX documents (resume, CV, project notes, or academic transcript) and Yarba will extract and merge your experience, skills, education, and projects. You can also import a transcript separately later from Portfolio."
        />

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ my: 4 }}>
          <PortfolioDocumentTips />
          <DocumentUploadDropzone
            files={selectedFiles}
            onFilesChange={setSelectedFiles}
            onValidationError={setError}
            disabled={busy}
          />
        </Box>

        <Divider sx={{ my: 3 }} />

        <Box sx={setupActionBarSx}>
          <Button variant="outlined" onClick={handleBack} disabled={busy}>
            Back
          </Button>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              gap: 1.5,
            }}
          >
            <Button
              variant="outlined"
              onClick={handleSkip}
              disabled={busy}
              startIcon={skipping ? <CircularProgress size={16} /> : undefined}
            >
              {skipping ? 'Skipping…' : 'Skip for now'}
            </Button>
            <Button
              variant="contained"
              onClick={handleUpload}
              disabled={selectedFiles.length === 0 || busy}
              startIcon={uploading ? <CircularProgress size={20} color="inherit" /> : null}
            >
              {uploading ? readingLabel : 'Upload & Continue'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default PortfolioUploadPage;
