import {
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  PictureAsPdf as PdfIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Container,
  Divider,
  Paper,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useTheme } from '@mui/material/styles';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditPageActionBar } from '../../components/common/EditPageActionBar';
import { InlinePdfViewer } from '../../components/common/InlinePdfViewer';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { SectionsEditor } from '../../components/sections/SectionsEditor';
import { useToast } from '../../contexts/ToastContext';
import { useInlinePdfPreview } from '../../hooks/useInlinePdfPreview';
import { resumeKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  downloadResumePdf,
  getResumeById,
  getResumePdf,
  updateResume,
} from '../../services/resumeService';
import type { Resume } from '../../types/models';
import { normalizeClientSections, type PortfolioSection } from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { resolvePdfBlob } from '../../utils/pdfDownload';
import { generateResumeTitle } from '../../utils/resumeTitle';

const EditResumePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const inlinePdf = useInlinePdfPreview();
  const [livePreviewOpen, setLivePreviewOpen] = useState(false);

  const [initialResume, setInitialResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobDescriptionUrl, setJobDescriptionUrl] = useState('');
  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [jobDescriptionExpanded, setJobDescriptionExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    inlinePdf.resetPreview();
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const resume = await getResumeById(id);
        if (!cancelled) {
          setInitialResume(resume);
          setTitle(resume.title || '');
          setJobTitle(resume.job_title || '');
          setCompanyName(resume.company_name || '');
          setJobDescription(resume.job_description || '');
          setJobDescriptionUrl(resume.job_description_url || '');
          setSections(normalizeClientSections(resume.content?.sections ?? []));
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setError(extractApiErrorMessage(e, 'Failed to load resume'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void fetchData();
    return () => {
      cancelled = true;
    };
  }, [id, inlinePdf.resetPreview]);

  const handleBack = () => navigate('/resumes');
  const handleView = () => id && navigate(`/resumes/${id}`);
  const syncedResumeName = useMemo(
    () => generateResumeTitle(companyName, jobTitle),
    [companyName, jobTitle]
  );

  const hasChanges = useMemo(() => {
    if (!initialResume) return false;
    const initialSections = normalizeClientSections(initialResume.content?.sections ?? []);
    return (
      title !== (initialResume.title || '') ||
      jobTitle !== (initialResume.job_title || '') ||
      companyName !== (initialResume.company_name || '') ||
      jobDescription !== (initialResume.job_description || '') ||
      jobDescriptionUrl !== (initialResume.job_description_url || '') ||
      JSON.stringify(sections) !== JSON.stringify(initialSections)
    );
  }, [companyName, initialResume, jobDescription, jobDescriptionUrl, jobTitle, sections, title]);

  const buildPayload = (): Partial<Resume> => ({
    title,
    job_title: jobTitle,
    company_name: companyName,
    job_description: jobDescription,
    job_description_url: jobDescriptionUrl || undefined,
    content: {
      ...(initialResume?.content ?? {}),
      sections: normalizeClientSections(sections),
    },
  });

  const persistInPlace = async () => {
    if (!id) return;
    const updated = await updateResume(id, buildPayload());
    setInitialResume(updated);
    setSections(normalizeClientSections(updated.content?.sections ?? []));
    queryClient.setQueryData(resumeKeys.detail(id), updated);
    await queryClient.invalidateQueries({ queryKey: resumeKeys.all });
  };

  const handleRefreshPdf = async () => {
    if (!id || saving) return;
    await inlinePdf.loadPdf(async () => {
      if (hasChanges) {
        setSaving(true);
        try {
          await persistInPlace();
        } finally {
          setSaving(false);
        }
      }
      return resolvePdfBlob(await getResumePdf(id), () => downloadResumePdf(id));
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
    if (!id) return;
    setSaving(true);
    setError(null);
    try {
      await persistInPlace();
      showSuccess('Resume updated successfully');
      navigate(`/resumes/${id}`);
    } catch (e: unknown) {
      showError(extractApiErrorMessage(e, 'Failed to update resume'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: { xs: 2, sm: 4 }, px: { xs: 2.5, sm: 3 } }}>
        <PageLoadingState />
      </Container>
    );
  }

  if (error || !initialResume) {
    return (
      <Container maxWidth="md" sx={{ mt: { xs: 2, sm: 4 }, px: { xs: 2.5, sm: 3 } }}>
        <PageErrorState
          title="Edit Resume"
          message={error ?? 'Resume not found.'}
          backLabel="Back to Resumes"
          onBack={handleBack}
        />
      </Container>
    );
  }

  const showSplitPane = isDesktop && livePreviewOpen;

  return (
    <Container
      maxWidth={showSplitPane ? 'xl' : 'md'}
      sx={{ mt: { xs: 2, sm: 4 }, mb: 4, px: { xs: 2.5, sm: 3 } }}
    >
      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, md: showSplitPane ? 6 : 12 }}>
          <Paper elevation={3} sx={{ p: { xs: 2, sm: 3 } }}>
            <ViewPageHeader title="Edit Resume" />

            <EditPageActionBar
              backLabel="Back to Resumes"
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

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Company Name"
                  fullWidth
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Job Title"
                  fullWidth
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Resume Name"
                  fullWidth
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  helperText="Used in the page heading and PDF filename."
                />
                <Box sx={{ mt: 1 }}>
                  <Button
                    variant="text"
                    size="small"
                    onClick={() => setTitle(syncedResumeName)}
                    disabled={title === syncedResumeName}
                  >
                    Sync from company & job
                  </Button>
                </Box>
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Job Description URL"
                  fullWidth
                  value={jobDescriptionUrl}
                  onChange={(e) => setJobDescriptionUrl(e.target.value)}
                  placeholder="https://example.com/job-posting"
                />
              </Grid>
              <Grid size={12}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 0.5 }}>
                  Job Description
                </Typography>
                <Box
                  sx={{
                    maxHeight: jobDescriptionExpanded ? 'none' : '120px',
                    overflow: jobDescriptionExpanded ? 'visible' : 'hidden',
                  }}
                >
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste or edit the job description here"
                  />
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
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <SectionsEditor sections={sections} onChange={setSections} />
          </Paper>
        </Grid>

        {showSplitPane && (
          <Grid size={{ xs: 12, md: 6 }}>
            <InlinePdfViewer
              title="Resume PDF Preview"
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
    </Container>
  );
};

export default EditResumePage;
