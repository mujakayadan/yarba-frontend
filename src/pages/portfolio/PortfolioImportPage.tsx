import { ArrowBack as ArrowBackIcon, UploadFile as UploadFileIcon } from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Divider, Paper, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { DocumentUploadDropzone } from '../../components/portfolio/DocumentUploadDropzone';
import { SectionsView } from '../../components/sections/SectionsView';
import { useUserPortfolio } from '../../hooks/usePortfolio';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  createPortfolioFromParsedData,
  parsePortfolioDocuments,
  updatePortfolioSections,
} from '../../services/portfolioService';
import { normalizeClientSections, type ParsedPortfolioData } from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const PortfolioImportPage: React.FC = () => {
  const navigate = useNavigate();
  const portfolioQuery = useUserPortfolio();
  const profileQuery = useUserProfile();

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ParsedPortfolioData | null>(null);

  const isMissingPortfolio =
    portfolioQuery.isError &&
    isAxiosError(portfolioQuery.error) &&
    portfolioQuery.error.response?.status === 404;

  const existingPortfolio = isMissingPortfolio ? undefined : portfolioQuery.data;

  if (portfolioQuery.isLoading) {
    return <PageLoadingState />;
  }

  const handleParse = async () => {
    if (selectedFiles.length === 0) return;
    setParsing(true);
    setError(null);
    try {
      const data = await parsePortfolioDocuments(selectedFiles);
      setParsedData({ sections: normalizeClientSections(data.sections ?? []) });
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to parse documents. Please try again.'));
    } finally {
      setParsing(false);
    }
  };

  const handleApply = async () => {
    if (!parsedData) return;
    setSaving(true);
    setError(null);
    try {
      if (existingPortfolio?._id) {
        await updatePortfolioSections(existingPortfolio._id, parsedData.sections);
      } else {
        await createPortfolioFromParsedData({
          sections: parsedData.sections,
          ...(profileQuery.data?._id ? { profile_id: profileQuery.data._id } : {}),
        });
      }
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
      navigate('/portfolio');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to save imported portfolio.'));
      setSaving(false);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 960,
        mx: 'auto',
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 4, sm: 5 },
      }}
    >
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/portfolio')} sx={{ mb: 2 }}>
        Back to Portfolio
      </Button>

      <ViewPageHeader
        title="Import Portfolio Documents"
        description="Upload one or more PDF or DOCX documents (resume, CV, project sheets, or transcripts). Yarba automatically discovers your sections and headings."
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
        <DocumentUploadDropzone
          files={selectedFiles}
          onFilesChange={setSelectedFiles}
          onValidationError={setError}
          disabled={parsing || saving}
        />

        <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
          <PagePrimaryButton
            startIcon={
              parsing ? <CircularProgress size={18} color="inherit" /> : <UploadFileIcon />
            }
            disabled={selectedFiles.length === 0 || parsing || saving}
            onClick={handleParse}
          >
            {parsing
              ? selectedFiles.length > 1
                ? `Reading ${selectedFiles.length} documents…`
                : 'Reading document…'
              : 'Parse Documents'}
          </PagePrimaryButton>
        </Box>
      </Paper>

      {parsedData && (
        <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" gutterBottom>
            Discovered Sections ({parsedData.sections.length})
          </Typography>
          {existingPortfolio && (
            <Alert severity="info" sx={{ mb: 2.5 }}>
              Saving will replace your portfolio sections with the extracted sections below. To
              merge coursework into Education without touching other sections, use Import Transcript
              instead.
            </Alert>
          )}
          <Divider sx={{ mb: 3 }} />

          <SectionsView sections={parsedData.sections} variant="accordions" />

          <Divider sx={{ my: 3 }} />

          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}
          >
            <Button variant="outlined" onClick={() => navigate('/portfolio')} disabled={saving}>
              Cancel
            </Button>
            <PagePrimaryButton
              startIcon={saving ? <CircularProgress size={18} color="inherit" /> : null}
              onClick={handleApply}
              disabled={saving || parsing}
            >
              {saving ? 'Saving…' : existingPortfolio ? 'Save to Portfolio' : 'Create Portfolio'}
            </PagePrimaryButton>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default PortfolioImportPage;
