import {
  ArrowBack as ArrowBackIcon,
  AutoFixHigh as AutoFixHighIcon,
  MailOutlined as CoverLetterIcon,
  Delete as DeleteIcon,
  ContentCopy as DuplicateIcon,
  Edit as EditIcon,
  FitScreen as FitScreenIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  MoreHoriz as MoreIcon,
  Palette as PaletteIcon,
  PictureAsPdf as PdfIcon,
  TrackChanges as TrackIcon,
  Visibility as VisibilityIcon,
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
  IconButton,
  Link,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useParams } from 'react-router-dom';
import { TrackApplicationDialog } from '../../components/applications/TrackApplicationDialog';
import { PdfPreviewDialog } from '../../components/common';
import {
  getResumeTemplateLabel,
  TemplatePickerDialog,
} from '../../components/common/TemplatePicker';
import { useCompactDialogProps } from '../../components/common/useCompactDialog';
import { AtsMatchCard } from '../../components/resume/AtsMatchCard';
import { SectionsView } from '../../components/sections/SectionsView';
import { SUPPORT_EMAIL } from '../../constants/contact';
import { useToast } from '../../contexts/ToastContext';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { resumeKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  deleteResume,
  downloadResumePdf,
  duplicateResume,
  fitResumePages,
  getResumeById,
  getResumePdf,
  regenerateResumeContent,
  updateResume,
} from '../../services/resumeService';
import { MONO_FONT_FAMILY } from '../../theme/fonts';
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
  const [viewingPdf, setViewingPdf] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const generatingPdf = viewingPdf || downloadingPdf;
  const [duplicating, setDuplicating] = useState(false);
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingResume, setDeletingResume] = useState(false);
  const [jobDescriptionExpanded, setJobDescriptionExpanded] = useState(false);
  const [regeneratingContent, setRegeneratingContent] = useState(false);
  const [generationErrorDialogOpen, setGenerationErrorDialogOpen] = useState(false);
  const [generationErrorMessage, setGenerationErrorMessage] = useState<string | null>(null);
  const [actionsAnchorEl, setActionsAnchorEl] = useState<null | HTMLElement>(null);
  const actionsMenuOpen = Boolean(actionsAnchorEl);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [switchingTemplate, setSwitchingTemplate] = useState(false);
  const [fitAnchorEl, setFitAnchorEl] = useState<null | HTMLElement>(null);
  const fitMenuOpen = Boolean(fitAnchorEl);
  const [fittingPages, setFittingPages] = useState<1 | 2 | null>(null);
  const pdfPreview = usePdfPreview();
  const compactDialog = useCompactDialogProps();

  useEffect(() => {
    let cancelled = false;
    const fetchResume = async () => {
      if (!id) return;

      setLoading(true);
      try {
        const data = await getResumeById(id);
        if (!cancelled) {
          setResume(data);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          debug.error('Failed to fetch resume:', err);
          setError(extractApiErrorMessage(err, 'Failed to fetch resume details'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchResume();
    return () => {
      cancelled = true;
    };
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

  const handleSelectTemplate = async (nextTemplateId: string) => {
    if (!id || !resume) return;
    setSwitchingTemplate(true);
    try {
      const updated = await updateResume(id, { template_id: nextTemplateId });
      setResume(updated);
      queryClient.setQueryData(resumeKeys.detail(id), updated);
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      setTemplatePickerOpen(false);
      showSuccess(`Switched template to ${getResumeTemplateLabel(nextTemplateId)}`);
      if (updated.portfolio_id) {
        setViewingPdf(true);
        try {
          const blob = await resolvePdfBlob(await getResumePdf(id, 30, true), () =>
            downloadResumePdf(id)
          );
          pdfPreview.openPreviewFromBlob(blob);
        } finally {
          setViewingPdf(false);
        }
      }
    } catch (err: unknown) {
      debug.error('Failed to switch template:', err);
      showError(extractApiErrorMessage(err, 'Failed to switch template'));
    } finally {
      setSwitchingTemplate(false);
    }
  };

  const handleFitPages = async (targetPages: 1 | 2) => {
    if (!id || !resume) return;
    setFitAnchorEl(null);
    setFittingPages(targetPages);
    try {
      const result = await fitResumePages(id, targetPages);
      setResume(result.resume);
      queryClient.setQueryData(resumeKeys.detail(id), result.resume);
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      showSuccess(result.message);
      if (result.resume.portfolio_id) {
        setViewingPdf(true);
        try {
          const blob = await resolvePdfBlob(await getResumePdf(id, 30, false), () =>
            downloadResumePdf(id)
          );
          pdfPreview.openPreviewFromBlob(blob);
        } finally {
          setViewingPdf(false);
        }
      }
    } catch (err: unknown) {
      debug.error('Failed to fit resume pages:', err);
      showError(extractApiErrorMessage(err, 'Failed to fit resume to target page count'));
    } finally {
      setFittingPages(null);
    }
  };

  const handleViewPdf = async () => {
    if (!id || !resume) return;
    if (!resume.portfolio_id) {
      showError(
        'This resume has no associated portfolio. Please update the resume with a valid portfolio first.'
      );
      return;
    }

    setViewingPdf(true);
    try {
      const blob = await resolvePdfBlob(await getResumePdf(id), () => downloadResumePdf(id));
      pdfPreview.openPreviewFromBlob(blob);
    } catch (err: unknown) {
      debug.error('Failed to load PDF:', err);
      const errorMsg = extractApiErrorMessage(
        err,
        'Failed to load PDF. Please try again later or contact support if the issue persists.'
      );
      setGenerationErrorMessage(errorMsg);
      setGenerationErrorDialogOpen(true);
    } finally {
      setViewingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!id || !resume) return;
    if (!resume.portfolio_id) {
      showError(
        'This resume has no associated portfolio. Please update the resume with a valid portfolio first.'
      );
      return;
    }

    setDownloadingPdf(true);
    try {
      const blob = await downloadResumePdf(id);
      await exportPdfBlob(blob, `${resume.title}.pdf`);
    } catch (err: unknown) {
      debug.error('Failed to download PDF:', err);
      setGenerationErrorMessage(
        `Could not download the PDF. Try regenerating it from the resume page, or contact ${SUPPORT_EMAIL} if it keeps failing.`
      );
      setGenerationErrorDialogOpen(true);
    } finally {
      setDownloadingPdf(false);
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
      <Box sx={{ width: '100%', py: 1 }}>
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
      <Box sx={{ width: '100%', py: 1 }}>
        <Alert severity="warning">Resume not found</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={handleBack} sx={{ mt: 2 }}>
          Back to Resumes
        </Button>
      </Box>
    );
  }

  const content = resume.content;
  const personal = content?.personal_information;
  const resumeSections = content?.sections ?? [];

  const safeJobUrl = safeExternalHref(resume.job_description_url);
  const targetLengthLabel = resume.target_pages
    ? `Target: ${resume.target_pages} ${resume.target_pages === 1 ? 'page' : 'pages'}${resume.layout_density === 'compact' ? ' (compact)' : ''}`
    : null;
  const metadataParts = [
    resume.job_title,
    resume.company_name,
    `Template: ${getResumeTemplateLabel(resume.template_id)}`,
    targetLengthLabel,
    `Updated ${formatDate(resume.updated_at)}`,
  ].filter(Boolean) as string[];

  const closeActionsMenu = () => setActionsAnchorEl(null);

  return (
    <Box sx={{ width: '100%', pb: 3 }}>
      <Breadcrumbs sx={{ mb: 1.5, fontSize: '0.8125rem' }}>
        <Link underline="hover" color="inherit" onClick={handleBack} sx={{ cursor: 'pointer' }}>
          Resumes
        </Link>
        <Typography sx={{ color: 'text.primary', fontSize: '0.8125rem' }}>
          {resume.title}
        </Typography>
      </Breadcrumbs>

      {/* Editorial Document Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'flex-end' },
          flexDirection: { xs: 'column', md: 'row' },
          gap: 2.5,
          pb: 2.5,
          mb: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontSize: { xs: '1.625rem', sm: '2rem' },
              mb: 1,
              overflowWrap: 'anywhere',
            }}
          >
            {resume.title}
          </Typography>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              fontFamily: MONO_FONT_FAMILY,
              fontSize: '0.75rem',
              color: 'text.secondary',
            }}
          >
            {metadataParts.map((part, idx) => (
              <Box
                key={part}
                component="span"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
              >
                {idx > 0 && (
                  <Box component="span" sx={{ opacity: 0.4 }}>
                    ·
                  </Box>
                )}
                <span>{part}</span>
              </Box>
            ))}
          </Box>
        </Box>

        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{
            flexWrap: 'wrap',
            alignItems: 'center',
            flexShrink: 0,
            width: { xs: '100%', md: 'auto' },
          }}
        >
          <Button
            variant="outlined"
            startIcon={<PaletteIcon />}
            onClick={() => setTemplatePickerOpen(true)}
            disabled={switchingTemplate || generatingPdf || fittingPages !== null}
            size="small"
          >
            {getResumeTemplateLabel(resume.template_id)}
          </Button>
          <Button
            variant="outlined"
            startIcon={fittingPages !== null ? <CircularProgress size={16} /> : <FitScreenIcon />}
            endIcon={fittingPages === null ? <KeyboardArrowDownIcon fontSize="small" /> : undefined}
            aria-controls={fitMenuOpen ? 'resume-fit-pages-menu' : undefined}
            aria-haspopup="true"
            aria-expanded={fitMenuOpen ? 'true' : undefined}
            onClick={(e) => setFitAnchorEl(e.currentTarget)}
            disabled={fittingPages !== null || generatingPdf || switchingTemplate}
            size="small"
          >
            {fittingPages !== null
              ? `Fitting to ${fittingPages}p...`
              : resume.target_pages
                ? `Fit (${resume.target_pages}p)`
                : 'Fit Pages'}
          </Button>
          <Menu
            id="resume-fit-pages-menu"
            anchorEl={fitAnchorEl}
            open={fitMenuOpen}
            onClose={() => setFitAnchorEl(null)}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            slotProps={{ paper: { sx: { mt: 1, minWidth: 220 } } }}
          >
            <MenuItem onClick={() => void handleFitPages(1)}>
              <ListItemText
                primary="Fit to 1 Page"
                secondary="Tighten spacing & trim to a single page"
              />
            </MenuItem>
            <MenuItem onClick={() => void handleFitPages(2)}>
              <ListItemText
                primary="Fit to 2 Pages"
                secondary="Balance content cleanly across 2 pages"
              />
            </MenuItem>
          </Menu>
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={handleEdit}
            disabled={regeneratingContent || fittingPages !== null}
            size="small"
          >
            Edit
          </Button>
          <Button
            variant="outlined"
            startIcon={viewingPdf ? <CircularProgress size={16} /> : <VisibilityIcon />}
            onClick={handleViewPdf}
            disabled={generatingPdf || regeneratingContent || fittingPages !== null}
            size="small"
          >
            {viewingPdf ? 'Loading...' : 'See PDF'}
          </Button>
          <Button
            variant="contained"
            startIcon={downloadingPdf ? <CircularProgress size={16} /> : <PdfIcon />}
            onClick={handleDownloadPdf}
            disabled={generatingPdf || regeneratingContent || fittingPages !== null}
            size="small"
          >
            {downloadingPdf ? 'Downloading...' : pdfExportActionLabel()}
          </Button>
          <Tooltip title="More actions">
            <IconButton
              aria-label="More resume actions"
              aria-controls={actionsMenuOpen ? 'resume-actions-menu' : undefined}
              aria-haspopup="true"
              aria-expanded={actionsMenuOpen ? 'true' : undefined}
              onClick={(e) => setActionsAnchorEl(e.currentTarget)}
              size="small"
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1.5,
                width: 36,
                height: 36,
              }}
            >
              <MoreIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {regeneratingContent && (
        <Alert severity="info" icon={<CircularProgress size={18} />} sx={{ mb: 2.5 }}>
          Regenerating resume content and recompiling PDF...
        </Alert>
      )}

      <Menu
        id="resume-actions-menu"
        anchorEl={actionsAnchorEl}
        open={actionsMenuOpen}
        onClose={closeActionsMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 220 } } }}
      >
        <MenuItem
          onClick={() => {
            closeActionsMenu();
            handleCreateCoverLetter();
          }}
        >
          <ListItemIcon>
            <CoverLetterIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Create Cover Letter</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            closeActionsMenu();
            setTrackDialogOpen(true);
          }}
        >
          <ListItemIcon>
            <TrackIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Track Application</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            closeActionsMenu();
            handleTailorAgain();
          }}
        >
          <ListItemIcon>
            <AutoFixHighIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Tailor for Another Role</ListItemText>
        </MenuItem>
        <MenuItem
          disabled={duplicating || generatingPdf || deletingResume}
          onClick={() => {
            closeActionsMenu();
            void handleDuplicate();
          }}
        >
          <ListItemIcon>
            {duplicating ? <CircularProgress size={16} /> : <DuplicateIcon fontSize="small" />}
          </ListItemIcon>
          <ListItemText>{duplicating ? 'Duplicating...' : 'Duplicate'}</ListItemText>
        </MenuItem>
        <MenuItem
          disabled={regeneratingContent || generatingPdf || deletingResume}
          onClick={() => {
            closeActionsMenu();
            void handleRegenerateContent();
          }}
        >
          <ListItemIcon>
            {regeneratingContent ? (
              <CircularProgress size={16} />
            ) : (
              <AutoFixHighIcon fontSize="small" />
            )}
          </ListItemIcon>
          <ListItemText>
            {regeneratingContent ? 'Regenerating...' : 'Regenerate Content'}
          </ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            closeActionsMenu();
            setDeleteDialogOpen(true);
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon sx={{ color: 'error.main' }}>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete Resume</ListItemText>
        </MenuItem>
      </Menu>

      <Box sx={{ width: '100%' }}>
        {(resume.job_description || resume.job_description_url) && (
          <Paper
            variant="outlined"
            sx={{ mb: 3, p: { xs: 2, sm: 2.5 }, borderRadius: 2, bgcolor: 'background.paper' }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                flexWrap: 'wrap',
                mb: 1.25,
              }}
            >
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.7rem',
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: 'text.secondary',
                }}
              >
                Job Description
              </Typography>
              {resume.job_description_url &&
                (safeJobUrl ? (
                  <Link
                    href={safeJobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ fontSize: '0.8125rem' }}
                  >
                    Open job posting
                  </Link>
                ) : (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {resume.job_description_url}
                  </Typography>
                ))}
            </Box>

            {resume.job_description && (
              <Box>
                <Box
                  sx={{
                    maxHeight: jobDescriptionExpanded ? 'none' : '96px',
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
        )}

        {resume.match_analysis && <AtsMatchCard matchAnalysis={resume.match_analysis} />}

        {personal && (personal.full_name || personal.email || personal.phone) && (
          <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5 }}>
            <Typography variant="h6" gutterBottom>
              Personal Information
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {personal.full_name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {[personal.email, personal.phone, personal.address].filter(Boolean).join(' • ')}
            </Typography>
          </Paper>
        )}

        <SectionsView sections={resumeSections} variant="cards" />
      </Box>

      <TemplatePickerDialog
        open={templatePickerOpen}
        kind="resume"
        currentTemplateId={resume.template_id}
        switching={switchingTemplate}
        onClose={() => setTemplatePickerOpen(false)}
        onSelect={(templateId) => void handleSelectTemplate(templateId)}
      />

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

      <Dialog
        {...compactDialog}
        open={deleteDialogOpen}
        onClose={() => (deletingResume ? undefined : setDeleteDialogOpen(false))}
      >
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
        onLoadError={() => showError('Failed to render PDF preview. Please try again.')}
        footerActions={
          pdfPreview.pdfUrl ? (
            <Button
              variant="contained"
              startIcon={downloadingPdf ? <CircularProgress size={16} /> : <PdfIcon />}
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              size="small"
            >
              {downloadingPdf ? 'Downloading...' : pdfExportActionLabel(true)}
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
