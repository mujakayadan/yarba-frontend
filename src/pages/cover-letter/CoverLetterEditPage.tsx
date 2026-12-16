import {
  ArrowBack as ArrowBackIcon,
  AutoFixHigh as GenerateIcon,
  PictureAsPdf as PdfIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  TextField,
  useMediaQuery,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useTheme } from '@mui/material/styles';
import { useMutation } from '@tanstack/react-query';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditPageActionBar } from '../../components/common/EditPageActionBar';
import { InlinePdfViewer } from '../../components/common/InlinePdfViewer';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { useToast } from '../../contexts/ToastContext';
import { useCoverLetter } from '../../hooks/useCoverLetters';
import { useInlinePdfPreview } from '../../hooks/useInlinePdfPreview';
import { useResume } from '../../hooks/useResumes';
import { coverLetterKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  downloadCoverLetterPdf,
  generateCoverLetterContent,
  generateCoverLetterPdf,
  updateCoverLetter,
} from '../../services/coverLetterService';
import type { CoverLetter } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { resolvePdfBlob } from '../../utils/pdfDownload';

const contentToEditableText = (content: CoverLetter['content']): string => {
  if (typeof content === 'string') {
    return content;
  }
  if (content == null) {
    return '';
  }
  return JSON.stringify(content, null, 2);
};

const CoverLetterEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const inlinePdf = useInlinePdfPreview();
  const [livePreviewOpen, setLivePreviewOpen] = useState(false);

  const { data: initialCoverLetter, isLoading, isError } = useCoverLetter(id);
  const { data: resume } = useResume(initialCoverLetter?.resume_id);

  const [content, setContent] = useState('');
  const [formSeeded, setFormSeeded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingMode, setGeneratingMode] = useState<'generate' | 'regenerate' | null>(null);
  const generating = generatingMode !== null;

  useEffect(() => {
    setFormSeeded(false);
    setContent('');
    inlinePdf.resetPreview();
  }, [id, inlinePdf.resetPreview]);

  useEffect(() => {
    if (initialCoverLetter && initialCoverLetter.id === id && !formSeeded) {
      setContent(contentToEditableText(initialCoverLetter.content));
      setFormSeeded(true);
    }
  }, [id, initialCoverLetter, formSeeded]);

  const updateMutation = useMutation({
    mutationFn: (newContent: string) => updateCoverLetter(id!, { content: newContent }),
    onSuccess: (updated) => {
      if (id) {
        queryClient.setQueryData(coverLetterKeys.detail(id), updated);
      }
      queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
    },
  });

  const pageTitle = resume?.title || initialCoverLetter?.id.slice(0, 8) || 'Cover Letter';

  const hasChanges = useMemo(() => {
    if (!initialCoverLetter) {
      return false;
    }
    return content !== contentToEditableText(initialCoverLetter.content);
  }, [content, initialCoverLetter]);

  const handleBack = () => {
    navigate('/cover-letters');
  };

  const handleView = () => {
    if (id) {
      navigate(`/cover-letters/${id}`);
    }
  };

  const handleGenerate = async (regenerate: boolean) => {
    if (!id || generating || saving) {
      return;
    }

    setGeneratingMode(regenerate ? 'regenerate' : 'generate');

    try {
      const updated = await generateCoverLetterContent(id, regenerate);
      if (id) {
        queryClient.setQueryData(coverLetterKeys.detail(id), updated);
      }
      setContent(contentToEditableText(updated.content));
      showSuccess(regenerate ? 'Cover letter regenerated' : 'Cover letter content generated');
    } catch (err: unknown) {
      showError(extractApiErrorMessage(err, 'Failed to generate cover letter content'));
    } finally {
      setGeneratingMode(null);
    }
  };

  const handleRefreshPdf = async () => {
    if (!id || saving || generating) return;
    await inlinePdf.loadPdf(async () => {
      if (hasChanges) {
        setSaving(true);
        try {
          await updateMutation.mutateAsync(content);
        } finally {
          setSaving(false);
        }
      }
      return resolvePdfBlob(await generateCoverLetterPdf(id), () => downloadCoverLetterPdf(id));
    });
  };

  const handleToggleLivePreview = () => {
    const nextOpen = !livePreviewOpen;
    setLivePreviewOpen(nextOpen);
    if (nextOpen && !inlinePdf.pdfUrl && !inlinePdf.loading) {
      void handleRefreshPdf();
    }
  };

  const handleSave = async () => {
    if (!id) {
      return;
    }

    setSaving(true);

    try {
      await updateMutation.mutateAsync(content);
      showSuccess('Cover letter updated successfully');
      navigate(`/cover-letters/${id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update cover letter';
      showError(message);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !initialCoverLetter) {
    return (
      <Box sx={{ p: 3, px: { xs: 2.5, sm: 3 } }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Cover letter not found.
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={handleBack}>
          Back to Cover Letters
        </Button>
      </Box>
    );
  }

  const showSplitPane = isDesktop && livePreviewOpen;

  return (
    <Box
      sx={{
        width: '100%',
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 4, sm: 4 },
      }}
    >
      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: showSplitPane ? 6 : 12 }}>
          <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 } }}>
            <ViewPageHeader title={pageTitle} />
            <EditPageActionBar
              backLabel="Back to Cover Letters"
              onBack={handleBack}
              onSave={handleSave}
              saving={saving}
              saveDisabled={!hasChanges}
              secondaryActions={
                <>
                  {isDesktop && (
                    <Button
                      variant={livePreviewOpen ? 'contained' : 'outlined'}
                      startIcon={<PdfIcon />}
                      onClick={handleToggleLivePreview}
                      aria-pressed={livePreviewOpen}
                    >
                      Live Preview
                    </Button>
                  )}
                  <Button variant="outlined" startIcon={<VisibilityIcon />} onClick={handleView}>
                    View
                  </Button>
                </>
              }
            />

            <Divider sx={{ mb: 2 }} />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2 }}>
              <Button
                variant="outlined"
                startIcon={
                  generatingMode === 'generate' ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <GenerateIcon />
                  )
                }
                onClick={() => handleGenerate(false)}
                disabled={generating || saving}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {generatingMode === 'generate' ? 'Generating...' : 'Generate'}
              </Button>
              <Button
                variant="outlined"
                startIcon={
                  generatingMode === 'regenerate' ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <GenerateIcon />
                  )
                }
                onClick={() => handleGenerate(true)}
                disabled={generating || saving}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {generatingMode === 'regenerate' ? 'Regenerating...' : 'Regenerate'}
              </Button>
            </Stack>

            <TextField
              fullWidth
              multiline
              minRows={16}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={generating || saving}
              label="Cover Letter Content"
              variant="outlined"
            />
          </Paper>
        </Grid>

        {showSplitPane && (
          <Grid size={{ xs: 12, md: 6 }}>
            <InlinePdfViewer
              title="Cover Letter PDF Preview"
              pdfUrl={inlinePdf.pdfUrl}
              loading={inlinePdf.loading}
              error={inlinePdf.error}
              pageNumber={inlinePdf.pageNumber}
              numPages={inlinePdf.numPages}
              onRefresh={() => void handleRefreshPdf()}
              onDocumentLoadSuccess={inlinePdf.onDocumentLoadSuccess}
              onPrevious={inlinePdf.previousPage}
              onNext={inlinePdf.nextPage}
              hasUnsavedChanges={hasChanges}
            />
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default CoverLetterEditPage;
