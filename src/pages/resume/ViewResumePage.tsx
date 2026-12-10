import {
  ArrowBack as ArrowBackIcon,
  AutoFixHigh as AutoFixHighIcon,
  MailOutlined as CoverLetterIcon,
  Delete as DeleteIcon,
  ContentCopy as DuplicateIcon,
  Edit as EditIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  PictureAsPdf as PdfIcon,
  TrackChanges as TrackIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Link,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useParams } from 'react-router-dom';
import { TrackApplicationDialog } from '../../components/applications/TrackApplicationDialog';
import {
  type CareerSectionItem,
  CareerSectionsView,
} from '../../components/career/CareerSectionsView';
import { PdfPreviewDialog } from '../../components/common';
import { useCompactDialogProps } from '../../components/common/useCompactDialog';
import { AtsMatchCard } from '../../components/resume/AtsMatchCard';
import { SUPPORT_EMAIL } from '../../constants/contact';
import { useToast } from '../../contexts/ToastContext';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { resumeKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  deleteResume,
  downloadResumePdf,
  duplicateResume,
  getResumeById,
  getResumePdf,
  regenerateResumeContent,
} from '../../services/resumeService';
import type { Resume } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';
import { createDebugger } from '../../utils/debug';
import { safeExternalHref } from '../../utils/openUrl';
import { exportPdfBlob, pdfExportActionLabel, resolvePdfBlob } from '../../utils/pdfDownload';

const debug = createDebugger('ViewResumePage');

const ViewResumePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingResume, setDeletingResume] = useState(false);
  const [jobDescriptionExpanded, setJobDescriptionExpanded] = useState(false);
  const [regeneratingContent, setRegeneratingContent] = useState(false);
  const [generationErrorDialogOpen, setGenerationErrorDialogOpen] = useState(false);
  const [generationErrorMessage, setGenerationErrorMessage] = useState<string | null>(null);
  const pdfPreview = usePdfPreview();
  const compactDialog = useCompactDialogProps();

  useEffect(() => {
    const fetchResume = async () => {
      if (!id) return;

      setLoading(true);
      try {
        const data = await getResumeById(id);
        setResume(data);
        setError(null);
      } catch (err: unknown) {
        debug.error('Failed to fetch resume:', err);
        setError(extractApiErrorMessage(err, 'Failed to fetch resume details'));
      } finally {
        setLoading(false);
      }
    };

    void fetchResume();
  }, [id]);

  const handleEdit = () => id && navigate(`/resumes/${id}/edit`);
  const handleBack = () => navigate('/resumes');
  const handleCreateCoverLetter = () => {
    if (id) {
      navigate(`/cover-letters/new?resumeId=${id}`);
    }
  };
  const handleTailorAgain = () => {
    if (!resume) return;
    navigate('/resumes/new', {
      state: {
        templateId: resume.template_id,
        jobTitle: resume.job_title,
        companyName: resume.company_name,
      },
    });
  };
  const handleDuplicate = async () => {
    if (!id) return;
    setDuplicating(true);
    try {
      const duplicated = await duplicateResume(id);
      queryClient.setQueryData(resumeKeys.detail(duplicated.id), duplicated);
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      showSuccess('Resume duplicated');
      navigate(`/resumes/${duplicated.id}`);
    } catch (err: unknown) {
      debug.error('Failed to duplicate resume:', err);
      showError(extractApiErrorMessage(err, 'Failed to duplicate resume'));
    } finally {
      setDuplicating(false);
    }
  };

  const handleViewPdf = async () => {
    if (!id || !resume) return;
    if (!resume.portfolio_id) {
      setError(
        'This resume has no associated portfolio. Please update the resume with a valid portfolio first.'
      );
      return;
    }

    setGeneratingPdf(true);
    try {
      const blob = await resolvePdfBlob(await getResumePdf(id), () => downloadResumePdf(id));
      pdfPreview.openPreviewFromBlob(blob);
    } catch (err: unknown) {
      debug.error('Failed to load PDF:', err);
      let errorMsg =
        'Failed to load PDF. Please try again later or contact support if the issue persists.';
      const axiosData = (err as { response?: { data?: unknown } })?.response?.data;
      if (axiosData instanceof Blob) {
        try {
          const errorText = await axiosData.text();
          if (errorText && errorText.length < 500 && !errorText.toLowerCase().includes('<html')) {
            errorMsg = `Failed to load PDF: ${errorText}`;
          }
        } catch (blobError) {
          debug.warn('Could not parse error response blob:', blobError);
        }
      } else if (
        err instanceof Error &&
        err.message &&
        !err.message.toLowerCase().includes('request failed')
      ) {
        errorMsg = err.message;
      }

      setGenerationErrorMessage(errorMsg);
      setGenerationErrorDialogOpen(true);
      setError(null);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!id || !resume) return;
    if (!resume.portfolio_id) {
      setError(
        'This resume has no associated portfolio. Please update the resume with a valid portfolio first.'
      );
      return;
    }

    setGeneratingPdf(true);
    try {
      const blob = await downloadResumePdf(id);
      await exportPdfBlob(blob, `${resume.title}.pdf`);
    } catch (err: unknown) {
      debug.error('Failed to download PDF:', err);
      setGenerationErrorMessage(
        `Could not download the PDF. Try regenerating it from the resume page, or contact ${SUPPORT_EMAIL} if it keeps failing.`
      );
      setGenerationErrorDialogOpen(true);
      setError(null);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!id) return;
    setDeletingResume(true);
    try {
      await deleteResume(id);
      queryClient.removeQueries({ queryKey: resumeKeys.detail(id) });
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      navigate('/resumes');
    } catch (err: unknown) {
      debug.error('Failed to delete resume:', err);
      setError(extractApiErrorMessage(err, 'Failed to delete resume'));
    } finally {
      setDeletingResume(false);
      setDeleteDialogOpen(false);
    }
  };

  const handleRegenerateContent = async () => {
    if (!id) return;
    setRegeneratingContent(true);
    setError(null);
    try {
      const updatedResume = await regenerateResumeContent(id, true);
      setResume(updatedResume);
      queryClient.setQueryData(resumeKeys.detail(id), updatedResume);
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      showSuccess('Resume content regenerated successfully!');
    } catch (err: unknown) {
      debug.error('Failed to regenerate content:', err);
      let regenerationErrorMsg =
        'Failed to regenerate content. Please try again or contact support.';
      if (err instanceof Error && err.message) {
        const lower = err.message.toLowerCase();
        if (lower.includes('pdf') || lower.includes('latex')) {
          regenerationErrorMsg =
            'Content was regenerated, but an error occurred during PDF creation. You can view the updated content, but PDF generation may fail until the issue is resolved.';
        } else if (!lower.includes('request failed')) {
          regenerationErrorMsg = err.message;
        }
      }
      setGenerationErrorMessage(regenerationErrorMsg);
      setGenerationErrorDialogOpen(true);
    } finally {
      setRegeneratingContent(false);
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
      <Box sx={{ width: '100%', p: 3, pl: { xs: 2.5, md: 3 }, pt: 2 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={handleBack}>
          Back to Resumes
        </Button>
      </Box>
    );
  }

  if (!resume) {
    return (
      <Box sx={{ width: '100%', p: 3, pl: { xs: 2.5, md: 3 }, pt: 2 }}>
        <Alert severity="warning">Resume not found</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={handleBack} sx={{ mt: 2 }}>
          Back to Resumes
        </Button>
      </Box>
    );
  }

  const content = resume.content;
  const sections: CareerSectionItem[] = [
    {
      key: 'personal_information',
      title: 'Personal Information',
      data: content?.personal_information,
    },
    { key: 'career_summary', title: 'Career Summary', data: content?.career_summary },
    { key: 'skills', title: 'Skills', data: content?.skills },
    { key: 'work_experience', title: 'Work Experience', data: content?.work_experience },
    { key: 'education', title: 'Education', data: content?.education },
    { key: 'projects', title: 'Projects', data: content?.projects },
    { key: 'certifications', title: 'Certifications', data: content?.certifications },
    { key: 'awards', title: 'Awards', data: content?.awards },
    { key: 'publications', title: 'Publications', data: content?.publications },
  ];

  const safeJobUrl = safeExternalHref(resume.job_description_url);

  return (
    <Box sx={{ width: '100%', p: 3, pl: { xs: 2.5, md: 3 }, pt: 2 }}>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link underline="hover" color="inherit" onClick={handleBack} sx={{ cursor: 'pointer' }}>
          Resumes
        </Link>
        <Typography sx={{ color: 'text.primary' }}>{resume.title}</Typography>
      </Breadcrumbs>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
          flexDirection: { xs: 'column', md: 'row' },
          gap: 2,
        }}
      >
        <Box sx={{ maxWidth: { xs: '100%', md: '60%' } }}>
          <Typography variant="h4" component="h1" gutterBottom>
            {resume.title}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
            {resume.job_title && (
              <Chip label={resume.job_title} color="primary" variant="outlined" size="small" />
            )}
            {resume.company_name && <Chip label={resume.company_name} size="small" />}
          </Stack>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Last updated: {formatDate(resume.updated_at)}
          </Typography>
        </Box>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{
            flexWrap: 'wrap',
            gap: 1,
            width: { xs: '100%', md: 'auto' },
            justifyContent: { xs: 'stretch', md: 'flex-end' },
            '& .MuiButton-root': { minHeight: 44, width: { xs: '100%', sm: 'auto' } },
          }}
        >
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={handleBack}
            size="small"
          >
            Back
          </Button>
          <Button variant="outlined" startIcon={<EditIcon />} onClick={handleEdit} size="small">
            Edit
          </Button>
          <Button
            variant="outlined"
            startIcon={<CoverLetterIcon />}
            onClick={handleCreateCoverLetter}
            size="small"
          >
            Create Cover Letter
          </Button>
          <Button
            variant="outlined"
            startIcon={duplicating ? <CircularProgress size={16} /> : <DuplicateIcon />}
            onClick={() => void handleDuplicate()}
            disabled={duplicating || generatingPdf || deletingResume}
            size="small"
          >
            {duplicating ? 'Duplicating...' : 'Duplicate'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<AutoFixHighIcon />}
            onClick={handleTailorAgain}
            size="small"
          >
            Tailor for Another Role
          </Button>
          <Button
            variant="outlined"
            startIcon={<TrackIcon />}
            onClick={() => setTrackDialogOpen(true)}
            size="small"
          >
            Track Application
          </Button>
          <Button
            variant="outlined"
            startIcon={regeneratingContent ? <CircularProgress size={16} /> : <AutoFixHighIcon />}
            onClick={handleRegenerateContent}
            disabled={regeneratingContent || generatingPdf || deletingResume}
            size="small"
          >
            {regeneratingContent ? 'Regenerating...' : 'Regenerate Content'}
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setDeleteDialogOpen(true)}
            size="small"
          >
            Delete
          </Button>
          <Button
            variant="outlined"
            startIcon={
              generatingPdf && !pdfPreview.open ? (
                <CircularProgress size={16} />
              ) : (
                <VisibilityIcon />
              )
            }
            onClick={handleViewPdf}
            disabled={generatingPdf}
            size="small"
          >
            {generatingPdf && !pdfPreview.open ? 'Loading...' : 'See PDF'}
          </Button>
          <Button
            variant="contained"
            startIcon={generatingPdf ? <CircularProgress size={16} /> : <PdfIcon />}
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
            size="small"
          >
            {generatingPdf ? 'Loading...' : pdfExportActionLabel()}
          </Button>
        </Stack>
      </Box>

      <Box sx={{ width: '100%' }}>
        <Paper elevation={0} sx={{ mb: 3, p: 2, bgcolor: 'grey.50' }}>
          <Typography variant="h6" component="div" gutterBottom color="primary">
            Resume Details
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                Template
              </Typography>
              <Typography variant="body2">{resume.template_id}</Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                Created
              </Typography>
              <Typography variant="body2">{formatDate(resume.created_at)}</Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                Updated
              </Typography>
              <Typography variant="body2">{formatDate(resume.updated_at)}</Typography>
            </Box>
          </Box>

          {resume.job_description_url && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                Job Description URL
              </Typography>
              {safeJobUrl ? (
                <Link href={safeJobUrl} target="_blank" rel="noopener noreferrer">
                  {resume.job_description_url}
                </Link>
              ) : (
                <Typography variant="body2">{resume.job_description_url}</Typography>
              )}
            </Box>
          )}

          {resume.job_description && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                Job Description
              </Typography>
              <Box
                sx={{
                  maxHeight: jobDescriptionExpanded ? 'none' : '100px',
                  overflow: jobDescriptionExpanded ? 'visible' : 'hidden',
                  position: 'relative',
                  pr: jobDescriptionExpanded ? 0 : '20px',
                }}
              >
                <ReactMarkdown>{resume.job_description}</ReactMarkdown>
              </Box>
              <Button
                size="small"
                sx={{ mt: 0.5 }}
                onClick={() => setJobDescriptionExpanded((prev) => !prev)}
                endIcon={
                  jobDescriptionExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />
                }
              >
                {jobDescriptionExpanded ? 'Show less' : 'View full description'}
              </Button>
            </Box>
          )}
        </Paper>

        {resume.match_analysis && <AtsMatchCard matchAnalysis={resume.match_analysis} />}

        <CareerSectionsView sections={sections} variant="cards" />
      </Box>

      <TrackApplicationDialog
        open={trackDialogOpen}
        onClose={() => setTrackDialogOpen(false)}
        initialValues={{
          resume_id: resume.id,
          job_title: resume.job_title ?? '',
          company_name: resume.company_name ?? '',
          job_url: resume.job_description_url ?? '',
          status: 'applied',
        }}
      />

      <Dialog {...compactDialog} open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Resume</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this resume? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={deletingResume}>
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            disabled={deletingResume}
            startIcon={deletingResume ? <CircularProgress size={16} /> : <DeleteIcon />}
          >
            {deletingResume ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      <PdfPreviewDialog
        open={pdfPreview.open}
        title={`${resume?.title || 'Resume'} PDF Preview`}
        pdfUrl={pdfPreview.pdfUrl}
        pageNumber={pdfPreview.pageNumber}
        numPages={pdfPreview.numPages}
        onClose={pdfPreview.closePreview}
        onDocumentLoadSuccess={pdfPreview.onDocumentLoadSuccess}
        onPrevious={pdfPreview.previousPage}
        onNext={pdfPreview.nextPage}
        onLoadError={(loadErr) => setError(loadErr.message)}
        footerActions={
          pdfPreview.pdfUrl ? (
            <Button
              variant="contained"
              startIcon={<PdfIcon />}
              onClick={handleDownloadPdf}
              size="small"
            >
              {pdfExportActionLabel(true)}
            </Button>
          ) : undefined
        }
      />

      <Dialog
        {...compactDialog}
        open={generationErrorDialogOpen}
        onClose={() => setGenerationErrorDialogOpen(false)}
      >
        <DialogTitle>Resume Generation Error</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {generationErrorMessage || 'An unexpected error occurred while generating the resume.'}
          </DialogContentText>
          <DialogContentText sx={{ mt: 2 }}>
            If the problem persists, please contact support.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGenerationErrorDialogOpen(false)}>Close</Button>
          <Button
            href={`mailto:${SUPPORT_EMAIL}?subject=Resume%20Generation%20Error`}
            variant="contained"
          >
            Contact Support
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ViewResumePage;
