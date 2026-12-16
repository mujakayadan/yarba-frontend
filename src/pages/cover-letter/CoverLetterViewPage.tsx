import {
  ArrowBack as ArrowBackIcon,
  Delete as DeleteIcon,
  ContentCopy as DuplicateIcon,
  Edit as EditIcon,
  Palette as PaletteIcon,
  PictureAsPdf as PdfIcon,
  TrackChanges as TrackIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Link as MuiLink,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation } from '@tanstack/react-query';
import type React from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TrackApplicationDialog } from '../../components/applications/TrackApplicationDialog';
import { PdfPreviewDialog } from '../../components/common/PdfPreviewDialog';
import {
  getCoverLetterTemplateLabel,
  TemplatePickerDialog,
} from '../../components/common/TemplatePicker';
import { useCompactDialogProps } from '../../components/common/useCompactDialog';
import { env } from '../../config/env';
import { useToast } from '../../contexts/ToastContext';
import { useCoverLetter } from '../../hooks/useCoverLetters';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { useResume } from '../../hooks/useResumes';
import { useUserProfile } from '../../hooks/useUserProfile';
import { coverLetterKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  deleteCoverLetter,
  downloadCoverLetterPdf,
  duplicateCoverLetter,
  generateCoverLetterPdf,
  updateCoverLetter,
} from '../../services/coverLetterService';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';
import { createDebugger } from '../../utils/debug';
import { safeExternalHref } from '../../utils/openUrl';
import { exportPdfBlob, pdfExportActionLabel, resolvePdfBlob } from '../../utils/pdfDownload';

const debug = createDebugger('CoverLetterViewPage');

const CoverLetterViewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const {
    data: coverLetter,
    isLoading: loading,
    isError,
    error: coverLetterError,
  } = useCoverLetter(id);
  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileIsError,
    error: profileQueryError,
  } = useUserProfile();
  const { data: resumeData } = useResume(coverLetter?.resume_id);

  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingCoverLetter, setDeletingCoverLetter] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [switchingTemplate, setSwitchingTemplate] = useState(false);

  const pdfPreview = usePdfPreview();
  const compactDialog = useCompactDialogProps();

  const error =
    isError && coverLetterError
      ? coverLetterError instanceof Error
        ? coverLetterError.message
        : 'Failed to fetch cover letter details'
      : null;

  const profileError =
    profileIsError && profileQueryError
      ? profileQueryError instanceof Error
        ? profileQueryError.message
        : 'Failed to load profile data.'
      : null;

  const resumeTitle = resumeData?.title ?? '';
  const coverLetterTitle = coverLetter
    ? resumeTitle || `Cover Letter (${coverLetter.resume_id.substring(0, 8)})`
    : '';

  const deleteMutation = useMutation({
    mutationFn: deleteCoverLetter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
    },
  });

  const handleSelectTemplate = async (nextTemplateId: string) => {
    if (!id) return;
    setSwitchingTemplate(true);
    setPdfError(null);
    try {
      const updated = await updateCoverLetter(id, { template_id: nextTemplateId });
      queryClient.setQueryData(coverLetterKeys.detail(id), updated);
      await queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
      setTemplatePickerOpen(false);
      showSuccess(`Switched template to ${getCoverLetterTemplateLabel(nextTemplateId)}`);
      setGeneratingPdf(true);
      try {
        const blob = await resolvePdfBlob(await generateCoverLetterPdf(id), () =>
          downloadCoverLetterPdf(id)
        );
        pdfPreview.openPreviewFromBlob(blob);
      } finally {
        setGeneratingPdf(false);
      }
    } catch (err: unknown) {
      debug.error('Failed to switch cover letter template:', err);
      showError(extractApiErrorMessage(err, 'Failed to switch template'));
    } finally {
      setSwitchingTemplate(false);
    }
  };

  const handleEdit = () => {
    if (id) {
      navigate(`/cover-letters/${id}/edit`);
    }
  };

  const handleDuplicate = async () => {
    if (!id) return;
    setDuplicating(true);
    try {
      const duplicated = await duplicateCoverLetter(id);
      queryClient.setQueryData(coverLetterKeys.detail(duplicated.id), duplicated);
      await queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
      showSuccess('Cover letter duplicated');
      navigate(`/cover-letters/${duplicated.id}`);
    } catch (err: unknown) {
      debug.error('Failed to duplicate cover letter:', err);
      showError(extractApiErrorMessage(err, 'Failed to duplicate cover letter'));
    } finally {
      setDuplicating(false);
    }
  };

  const handleBack = () => {
    navigate('/cover-letters');
  };

  const handleDelete = () => {
    setDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!id) return;

    setDeletingCoverLetter(true);
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(id);
      navigate('/cover-letters');
    } catch (err: unknown) {
      debug.error('Failed to delete cover letter:', err);
      setDeleteError('Failed to delete cover letter. Please try again.');
      setDeleteDialogOpen(false);
    } finally {
      setDeletingCoverLetter(false);
    }
  };

  const handleViewPdf = async () => {
    if (!id || !coverLetter) return;

    setGeneratingPdf(true);
    try {
      const blob = await resolvePdfBlob(await generateCoverLetterPdf(id), () =>
        downloadCoverLetterPdf(id)
      );
      pdfPreview.openPreviewFromBlob(blob);
    } catch (err: unknown) {
      debug.error('Failed to generate PDF:', err);
      setPdfError(extractApiErrorMessage(err, 'Failed to generate PDF. Please try again.'));
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!id || !coverLetter) return;

    setGeneratingPdf(true);
    try {
      const blob = coverLetter.has_pdf
        ? await downloadCoverLetterPdf(id)
        : await resolvePdfBlob(await generateCoverLetterPdf(id), () => downloadCoverLetterPdf(id));
      const filename = coverLetterTitle ? `${coverLetterTitle}.pdf` : `cover-letter-${id}.pdf`;
      await exportPdfBlob(blob, filename);
    } catch (err: unknown) {
      debug.error('Failed to download PDF:', err);
      setPdfError(extractApiErrorMessage(err, 'Failed to download PDF. Please try again.'));
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        sx={{
          width: '100%',
          p: 3,
          pl: { xs: 2.5, md: 3 },
          pt: 2,
        }}
      >
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={handleBack}>
          Back to Cover Letters
        </Button>
      </Box>
    );
  }

  if (!coverLetter) {
    return (
      <Box
        sx={{
          width: '100%',
          p: 3,
          pl: { xs: 2.5, md: 3 },
          pt: 2,
        }}
      >
        <Alert severity="warning">Cover letter not found.</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={handleBack} sx={{ mt: 2 }}>
          Back to Cover Letters
        </Button>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        p: 3,
        pl: { xs: 2.5, md: 3 },
        pt: 2,
      }}
    >
      {/* Navigation breadcrumbs */}
      <Breadcrumbs sx={{ mb: 3 }}>
        <MuiLink underline="hover" color="inherit" onClick={handleBack} sx={{ cursor: 'pointer' }}>
          Cover Letters
        </MuiLink>
        <Typography
          sx={{
            color: 'text.primary',
          }}
        >
          {coverLetterTitle}
        </Typography>
      </Breadcrumbs>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
          mb: 3,
          gap: 2,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{
            flexWrap: 'wrap',
            gap: 1,
            width: { xs: '100%', md: 'auto' },
            justifyContent: { xs: 'stretch', md: 'flex-end' },
            '& .MuiButton-root': {
              minHeight: 44,
              width: { xs: '100%', sm: 'auto' },
            },
          }}
        >
          {/* Add Back button similar to ViewResumePage */}
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={handleBack}
            size="small"
          >
            Back
          </Button>
          <Button
            startIcon={<PaletteIcon />}
            variant="outlined"
            onClick={() => setTemplatePickerOpen(true)}
            disabled={switchingTemplate || generatingPdf}
          >
            {getCoverLetterTemplateLabel(coverLetter.template_id)}
          </Button>
          <Button
            startIcon={generatingPdf ? <CircularProgress size={16} /> : <PdfIcon />}
            variant="outlined"
            onClick={handleViewPdf}
            disabled={generatingPdf}
          >
            {generatingPdf ? 'Loading...' : 'View PDF'}
          </Button>
          <Button
            startIcon={generatingPdf ? <CircularProgress size={16} color="inherit" /> : <PdfIcon />}
            variant="contained"
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
          >
            {generatingPdf ? 'Loading...' : pdfExportActionLabel()}
          </Button>
          <Button startIcon={<EditIcon />} onClick={handleEdit} variant="outlined">
            Edit
          </Button>
          <Button
            startIcon={duplicating ? <CircularProgress size={16} /> : <DuplicateIcon />}
            onClick={() => void handleDuplicate()}
            variant="outlined"
            disabled={duplicating || generatingPdf}
          >
            {duplicating ? 'Duplicating...' : 'Duplicate'}
          </Button>
          <Button
            startIcon={<TrackIcon />}
            onClick={() => setTrackDialogOpen(true)}
            variant="outlined"
          >
            Track Application
          </Button>
          <Button
            startIcon={<DeleteIcon />}
            onClick={handleDelete}
            variant="outlined"
            color="error"
          >
            Delete
          </Button>
        </Stack>
      </Box>

      {/* Cover Letter Content */}
      {(deleteError || pdfError) && (
        <Stack spacing={1} sx={{ mb: 2 }}>
          {deleteError && (
            <Alert severity="error" onClose={() => setDeleteError(null)}>
              {deleteError}
            </Alert>
          )}
          {pdfError && (
            <Alert severity="error" onClose={() => setPdfError(null)}>
              {pdfError}
            </Alert>
          )}
        </Stack>
      )}
      <Box sx={{ width: '100%' }}>
        {/* Cover Letter Details */}
        <Paper elevation={0} sx={{ mb: 3, p: 2, bgcolor: 'grey.50' }}>
          <Typography variant="h6" component="div" gutterBottom color="primary">
            Cover Letter Details
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Grid container spacing={2}>
            {[
              { label: 'Template', value: getCoverLetterTemplateLabel(coverLetter.template_id) },
              { label: 'Created', value: formatDate(coverLetter.created_at) },
              { label: 'Updated', value: formatDate(coverLetter.updated_at) },
              { label: 'Resume ID', value: coverLetter.resume_id },
              { label: 'Has PDF', value: coverLetter.has_pdf ? 'Yes' : 'No' },
            ].map(({ label, value }) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={label}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                  {label}
                </Typography>
                <Typography variant="body2">{value}</Typography>
              </Grid>
            ))}
          </Grid>
        </Paper>

        {/* Cover Letter Content */}
        <Paper elevation={0} sx={{ mb: 3, p: 2, bgcolor: 'grey.50' }}>
          <Typography variant="h6" component="div" gutterBottom color="primary">
            Cover Letter Content
          </Typography>
          <Divider sx={{ mb: 2 }} />

          {/* Cover Letter Content - Re-applying visual structure */}
          {coverLetter.content && typeof coverLetter.content === 'string' ? (
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, sm: 5 },
                backgroundColor: '#fcfcfc',
                backgroundImage: (theme) =>
                  `linear-gradient(to bottom, ${theme.palette.background.default}, ${theme.palette.background.paper} 15%)`,
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                fontFamily: '"Georgia", serif',
                lineHeight: 1.6,
                maxWidth: '800px',
                margin: '0 auto',
                position: 'relative',
              }}
            >
              {/* Personal Information Header - Use profileData now */}
              {profileLoading ? (
                <Box sx={{ textAlign: 'center', my: 2 }}>
                  <CircularProgress size={20} />
                </Box>
              ) : profileError ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Error loading profile data: {profileError}
                </Alert>
              ) : profileData?.personal_information ? (
                <Box sx={{ mb: 4, textAlign: 'center', borderBottom: '1px solid #eee', pb: 3 }}>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      mb: 1,
                      color: '#333',
                    }}
                  >
                    {profileData.personal_information.full_name}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {profileData.personal_information.email || ''}
                    {profileData.personal_information.phone &&
                      ` | ${profileData.personal_information.phone}`}
                    {(
                      [
                        ['Website', profileData.personal_information.website],
                        ['LinkedIn', profileData.personal_information.linkedin],
                        ['GitHub', profileData.personal_information.github],
                      ] as const
                    ).map(([label, rawUrl]) => {
                      const href = safeExternalHref(rawUrl);
                      return href ? (
                        <span key={label}>
                          {' | '}
                          <MuiLink
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            color="inherit"
                          >
                            {label}
                          </MuiLink>
                        </span>
                      ) : null;
                    })}
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ mb: 4, textAlign: 'center', borderBottom: '1px solid #eee', pb: 3 }}>
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                    }}
                  >
                    Personal information not available.
                  </Typography>
                </Box>
              )}

              {/* Cover Letter Body */}
              <Typography
                variant="body1"
                sx={{
                  whiteSpace: 'pre-wrap',
                  mb: 5,
                  fontSize: '1.02rem',
                  color: '#222',
                  textAlign: 'justify',
                }}
              >
                {coverLetter.content}
              </Typography>

              {/* Closing and Signature */}
              <Box sx={{ mt: 6 }}>
                <Typography
                  variant="body1"
                  sx={{ mb: 4, fontStyle: 'normal', fontSize: '1.02rem' }}
                >
                  Sincerely,
                </Typography>
                {/* Signature Image */}
                <Box sx={{ height: 60, mb: 1 }}>
                  {profileData?.signature_key && (
                    <img
                      // Prepend CloudFront URL and use signature_key
                      src={`${env.cloudfrontUrl}${profileData.signature_key}`}
                      alt="Signature"
                      style={{ maxHeight: '60px', maxWidth: '200px' }}
                    />
                  )}
                </Box>
                <Typography
                  variant="body1"
                  sx={{
                    fontWeight: 500,
                    borderTop: '1px solid #eaeaea',
                    pt: 1,
                    display: 'inline-block',
                    fontSize: '1.02rem',
                  }}
                >
                  {profileData?.personal_information?.full_name || ''}
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <Typography sx={{ color: '#555', fontSize: '0.9rem' }}>
                    {new Date().toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </Typography>
                </Box>
              </Box>
            </Paper>
          ) : (
            <Typography
              variant="body2"
              sx={{
                color: 'text.secondary',
              }}
            >
              No content is available or content is not in the expected format. Generate or edit the
              cover letter to add content.
            </Typography>
          )}
        </Paper>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog {...compactDialog} open={deleteDialogOpen} onClose={handleCloseDeleteDialog}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this cover letter? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog} color="primary" disabled={deletingCoverLetter}>
            Cancel
          </Button>
          <Button onClick={handleConfirmDelete} color="error" disabled={deletingCoverLetter}>
            {deletingCoverLetter ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      <TemplatePickerDialog
        open={templatePickerOpen}
        kind="cover-letter"
        currentTemplateId={coverLetter.template_id}
        switching={switchingTemplate}
        onClose={() => setTemplatePickerOpen(false)}
        onSelect={(templateId) => void handleSelectTemplate(templateId)}
      />

      <TrackApplicationDialog
        open={trackDialogOpen}
        onClose={() => setTrackDialogOpen(false)}
        initialValues={{
          resume_id: coverLetter.resume_id,
          cover_letter_id: coverLetter.id,
          job_title: resumeData?.job_title ?? '',
          company_name: resumeData?.company_name ?? '',
          job_url: resumeData?.job_description_url ?? '',
          status: 'applied',
        }}
      />

      <PdfPreviewDialog
        open={pdfPreview.open}
        title={coverLetterTitle}
        pdfUrl={pdfPreview.pdfUrl}
        pageNumber={pdfPreview.pageNumber}
        numPages={pdfPreview.numPages}
        onClose={pdfPreview.closePreview}
        onDocumentLoadSuccess={pdfPreview.onDocumentLoadSuccess}
        onPrevious={pdfPreview.previousPage}
        onNext={pdfPreview.nextPage}
        footerActions={
          <Button
            startIcon={<PdfIcon />}
            variant="contained"
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
            size="small"
          >
            {pdfExportActionLabel(true)}
          </Button>
        }
      />
    </Box>
  );
};

export default CoverLetterViewPage;
