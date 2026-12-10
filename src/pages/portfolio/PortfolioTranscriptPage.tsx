import {
  ArrowBack as ArrowBackIcon,
  Save as SaveIcon,
  School as SchoolIcon,
} from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Divider, Paper, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EducationEditor } from '../../components/career/CareerSectionsEditor';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { DocumentUploadDropzone } from '../../components/portfolio/DocumentUploadDropzone';
import { useUserPortfolio } from '../../hooks/usePortfolio';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  createPortfolio,
  parseTranscriptDocuments,
  updateEducation,
} from '../../services/portfolioService';
import type { EducationFormItem } from '../../types/portfolioEdit';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { mapPortfolioToEditForm } from '../../utils/portfolioEditMappers';
import { mergeEducationFromTranscript } from '../../utils/transcriptMerge';

const PortfolioTranscriptPage: React.FC = () => {
  const navigate = useNavigate();
  const portfolioQuery = useUserPortfolio();
  const profileQuery = useUserProfile();

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mergedEducation, setMergedEducation] = useState<EducationFormItem[] | null>(null);
  const [summaryMessage, setSummaryMessage] = useState<string | null>(null);

  const isMissingPortfolio =
    portfolioQuery.isError &&
    isAxiosError(portfolioQuery.error) &&
    portfolioQuery.error.response?.status === 404;

  const existingPortfolio = isMissingPortfolio ? undefined : portfolioQuery.data;

  if (portfolioQuery.isLoading) {
    return <PageLoadingState />;
  }

  if (portfolioQuery.isError && !isMissingPortfolio) {
    return (
      <PageErrorState
        title="Import Academic Transcript"
        message={extractApiErrorMessage(portfolioQuery.error, 'Failed to load your portfolio.')}
        backLabel="Back to Portfolio"
        onBack={() => navigate('/portfolio')}
      />
    );
  }

  const handleParseTranscripts = async () => {
    if (selectedFiles.length === 0) return;

    setParsing(true);
    setError(null);
    setSummaryMessage(null);
    try {
      const response = await parseTranscriptDocuments(selectedFiles);
      const existingEducation = existingPortfolio
        ? mapPortfolioToEditForm(existingPortfolio).education
        : [];
      const result = mergeEducationFromTranscript(existingEducation, response.education);

      setMergedEducation(result.merged);
      const parts: string[] = [];
      if (result.matchedCount > 0) {
        parts.push(
          `matched ${result.matchedCount} existing ${result.matchedCount === 1 ? 'degree' : 'degrees'}`
        );
      }
      if (result.addedCount > 0) {
        parts.push(
          `added ${result.addedCount} new ${result.addedCount === 1 ? 'degree' : 'degrees'}`
        );
      }
      parts.push(
        `imported ${result.addedCoursesCount} ${result.addedCoursesCount === 1 ? 'course' : 'courses'}`
      );
      setSummaryMessage(
        `Parsed ${response.source_files.join(', ')}: ${parts.join(', ')}. Review below before saving.`
      );
    } catch (err: unknown) {
      setError(
        extractApiErrorMessage(err, 'Could not parse transcript document(s). Please try again.')
      );
    } finally {
      setParsing(false);
    }
  };

  const handleSaveEducation = async () => {
    if (!mergedEducation) return;

    setSaving(true);
    setError(null);
    try {
      if (existingPortfolio?._id) {
        await updateEducation(existingPortfolio._id, mergedEducation);
      } else {
        await createPortfolio({
          ...(profileQuery.data?._id ? { profile_id: profileQuery.data._id } : {}),
          education: mergedEducation,
        });
      }
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
      navigate('/portfolio?tab=3');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to save transcript courses to your portfolio.'));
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
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/portfolio?tab=3')}
        sx={{ mb: 2 }}
      >
        Back to Education
      </Button>

      <ViewPageHeader
        title="Import Academic Transcript"
        description="Upload unofficial or official transcript PDFs or DOCX files. Yarba extracts degrees, GPAs, and coursework and merges them into your Education section without overwriting other portfolio sections."
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          1. Upload Transcript Files
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2.5 }}>
          You can upload multiple transcript files (for example, undergraduate and graduate
          transcripts or multi-part grade reports).
        </Typography>

        <DocumentUploadDropzone
          files={selectedFiles}
          onFilesChange={setSelectedFiles}
          onValidationError={setError}
          disabled={parsing || saving}
          nativeTitle="Tap to choose transcript PDF or DOCX files"
          desktopTitle="Drag and drop transcript PDF or DOCX files, or click to browse"
          chooseLabel="Choose transcripts"
        />

        <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
          <PagePrimaryButton
            startIcon={parsing ? <CircularProgress size={18} color="inherit" /> : <SchoolIcon />}
            disabled={selectedFiles.length === 0 || parsing || saving}
            onClick={handleParseTranscripts}
          >
            {parsing
              ? selectedFiles.length > 1
                ? `Parsing ${selectedFiles.length} transcripts…`
                : 'Parsing transcript…'
              : 'Parse Transcript'}
          </PagePrimaryButton>
        </Box>
      </Paper>

      {mergedEducation && (
        <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" gutterBottom>
            2. Review & Merge Into Education
          </Typography>
          <Divider sx={{ mb: 2.5 }} />

          {summaryMessage && (
            <Alert severity="success" sx={{ mb: 3 }}>
              {summaryMessage}
            </Alert>
          )}

          <EducationEditor
            items={mergedEducation.map((edu) => ({ ...edu, courses: [] }))}
            onChange={(next) =>
              setMergedEducation(
                next.map((edu) => ({
                  degree_type: edu.degree_type ?? '',
                  degree: edu.degree ?? '',
                  university_name: edu.university_name ?? '',
                  time: edu.time ?? '',
                  location: edu.location ?? '',
                  GPA: edu.GPA ?? '',
                  transcript: edu.transcript,
                }))
              )
            }
          />

          <Divider sx={{ my: 3 }} />

          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column-reverse', sm: 'row' },
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Button
              variant="outlined"
              disabled={saving || parsing}
              onClick={() => navigate('/portfolio?tab=3')}
            >
              Cancel
            </Button>
            <PagePrimaryButton
              startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
              disabled={saving || parsing}
              onClick={handleSaveEducation}
            >
              {saving ? 'Saving…' : 'Save Education to Portfolio'}
            </PagePrimaryButton>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default PortfolioTranscriptPage;
