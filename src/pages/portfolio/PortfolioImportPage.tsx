import { ArrowBack as ArrowBackIcon, UploadFile as UploadFileIcon } from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Divider, Paper, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  type CareerSectionItem,
  CareerSectionsView,
} from '../../components/career/CareerSectionsView';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { DocumentUploadDropzone } from '../../components/portfolio/DocumentUploadDropzone';
import { useUserPortfolio } from '../../hooks/usePortfolio';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  createPortfolioFromParsedData,
  parsePortfolioDocuments,
  patchPortfolio,
} from '../../services/portfolioService';
import type { ParsedPortfolioData } from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const normalizeCertificationItems = (
  items?: Array<string | { name?: string; issuer?: string; date?: string }>
) => (items ?? []).map((item) => (typeof item === 'string' ? { name: item } : item));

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
      setParsedData(data);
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
        await patchPortfolio(existingPortfolio._id, parsedData);
      } else {
        await createPortfolioFromParsedData({
          ...parsedData,
          ...(profileQuery.data?._id ? { profile_id: profileQuery.data._id } : {}),
        } as ParsedPortfolioData);
      }
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
      navigate('/portfolio');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to save imported portfolio.'));
      setSaving(false);
    }
  };

  const normalizedCertifications = normalizeCertificationItems(
    parsedData?.certifications as Array<string | { name?: string }> | undefined
  );

  const sections: CareerSectionItem[] = parsedData
    ? [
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
      ]
    : [];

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
        description="Upload one or more PDF or DOCX documents (resume, CV, project writeups) to build or refresh your portfolio."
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
            Preview Extracted Portfolio
          </Typography>
          {existingPortfolio && (
            <Alert severity="info" sx={{ mb: 2.5 }}>
              Saving will replace your portfolio sections with the extracted content below. To add
              coursework without touching other sections, use Import Transcript instead.
            </Alert>
          )}
          <Divider sx={{ mb: 3 }} />

          <CareerSectionsView sections={sections} variant="accordions" sortByDate />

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
