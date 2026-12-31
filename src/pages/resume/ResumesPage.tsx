import {
  MailOutlined as CoverLetterIcon,
  ContentCopy as DuplicateIcon,
  Link as LinkIcon,
  AutoFixHigh as TailorIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  ListItemIcon,
  MenuItem,
  Select,
  type SelectChangeEvent,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DocumentListPage } from '../../components/common/DocumentListPage';
import { useCompactDialogProps } from '../../components/common/useCompactDialog';
import { useToast } from '../../contexts/ToastContext';
import { useUserPortfolio } from '../../hooks/usePortfolio';
import { useResumes } from '../../hooks/useResumes';
import { resumeKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { dismissJob, getJobs } from '../../services/resumeJobs';
import {
  deleteResume,
  downloadResumePdf,
  duplicateResume,
  getResumePdf,
  updateResume,
} from '../../services/resumeService';
import type { Resume } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { resolvePdfBlob } from '../../utils/pdfDownload';

const formatUnderscoredText = (text?: string | null): string =>
  text
    ? text
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : '-';

const getJobTitle = (resume: Resume): string => resume.job_title || '';

const ResumesPage: React.FC = () => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const compactDialog = useCompactDialogProps();

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [portfolioDialogOpen, setPortfolioDialogOpen] = useState(false);
  const [targetResumeId, setTargetResumeId] = useState<string | null>(null);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState('');
  const [updatingResume, setUpdatingResume] = useState(false);

  const {
    data: resumesData,
    isLoading,
    isFetching,
  } = useResumes(
    useMemo(
      () => ({
        skip: (page - 1) * pageSize,
        limit: pageSize,
        search_term: debouncedSearchTerm || undefined,
        sort_by: 'updated_desc',
      }),
      [page, pageSize, debouncedSearchTerm]
    )
  );
  const { data: userPortfolio, isLoading: loadingPortfolios } = useUserPortfolio();

  const deleteResumeMutation = useMutation({
    mutationFn: deleteResume,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: resumeKeys.all });
    },
  });

  const duplicateResumeMutation = useMutation({
    mutationFn: duplicateResume,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      showSuccess('Resume duplicated');
    },
    onError: (err: unknown) => {
      showError(extractApiErrorMessage(err, 'Failed to duplicate resume'));
    },
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchTerm(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (portfolioDialogOpen && !selectedPortfolioId && userPortfolio?._id) {
      setSelectedPortfolioId(userPortfolio._id);
    }
  }, [portfolioDialogOpen, selectedPortfolioId, userPortfolio?._id]);

  const openPortfolioDialog = (resumeId: string) => {
    setTargetResumeId(resumeId);
    setPortfolioDialogOpen(true);
    if (userPortfolio?._id) {
      setSelectedPortfolioId(userPortfolio._id);
    } else if (!loadingPortfolios) {
      showError('No portfolio found. Create a portfolio first.');
    }
  };

  const handleUpdatePortfolio = async () => {
    if (!targetResumeId || !selectedPortfolioId) return;
    setUpdatingResume(true);
    try {
      await updateResume(targetResumeId, { portfolio_id: selectedPortfolioId });
      queryClient.invalidateQueries({ queryKey: resumeKeys.all });
      showSuccess('Resume successfully updated with new portfolio');
    } catch {
      showError('Failed to update resume with new portfolio');
    } finally {
      setUpdatingResume(false);
      setPortfolioDialogOpen(false);
    }
  };

  const availablePortfolios = userPortfolio ? [userPortfolio] : [];

  const jobs = useQuery({
    queryKey: ['resume-jobs'],
    queryFn: getJobs,
    refetchOnMount: 'always',
    refetchInterval: (query) =>
      query.state.data?.some((job) => !['failed', 'cancelled', 'completed'].includes(job.state))
        ? 5000
        : false,
  });
  const completed = jobs.data?.find((job) => job.state === 'completed')?.job_id;
  useEffect(() => {
    if (completed) void queryClient.invalidateQueries({ queryKey: resumeKeys.all });
  }, [completed]);
  const dismiss = useMutation({
    mutationFn: dismissJob,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resume-jobs'] }),
    onError: () => showError('Could not dismiss this job. Refresh and try again.'),
  });
  const active =
    jobs.data?.filter((job) => !['cancelled', 'completed', 'failed'].includes(job.state)) ?? [];
  const failed = jobs.data?.filter((job) => job.state === 'failed') ?? [];
  return (
    <>
      {active.map((job) => (
        <Alert
          key={job.job_id}
          sx={{ mb: 1 }}
          severity="info"
          action={
            <Button onClick={() => navigate('/resumes/new?job=' + job.job_id)}>
              View progress
            </Button>
          }
        >
          {job.message}
        </Alert>
      ))}
      {failed.length > 0 && (
        <Box component="details" sx={{ mb: 2 }}>
          <Box component="summary" sx={{ cursor: 'pointer', color: 'text.secondary', py: 1 }}>
            Past failed attempts ({failed.length})
          </Box>
          {failed.map((job) => (
            <Alert key={job.job_id} severity="warning" sx={{ mb: 1 }}>
              {job.message}
              <Box>
                <Button onClick={() => navigate('/resumes/new?job=' + job.job_id)}>
                  Review job {job.job_id.slice(-6)}
                </Button>
                <Button disabled={dismiss.isPending} onClick={() => dismiss.mutate(job.job_id)}>
                  Dismiss
                </Button>
              </Box>
            </Alert>
          ))}
        </Box>
      )}
      <DocumentListPage<Resume>
        title="Resumes"
        description="Create role-specific resumes from your portfolio, then edit, preview, and export them."
        createLabel="Create resume"
        onCreate={() => navigate('/resumes/new')}
        searchPlaceholder="Search resumes..."
        searchTerm={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setPage(1);
        }}
        emptyTitle="Create your first tailored resume"
        emptyDescription="Paste a job description and Yarba will tailor your portfolio to the role."
        emptySearchTitle="No matching resumes"
        loading={isLoading || isFetching}
        items={resumesData?.items ?? []}
        total={resumesData?.total ?? 0}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemNoun="resume"
        tableAriaLabel="resumes table"
        getId={(r) => r.id}
        getTitle={(r) => formatUnderscoredText(getJobTitle(r)) || r.title || 'Untitled resume'}
        getSubtitle={(r) => formatUnderscoredText(r.company_name) || undefined}
        getUpdatedAt={(r) => r.updated_at}
        columns={[
          { label: 'Company', render: (r) => formatUnderscoredText(r.company_name) },
          { label: 'Position', render: (r) => formatUnderscoredText(getJobTitle(r)) },
        ]}
        onView={(r) => navigate(`/resumes/${r.id}`)}
        onEdit={(r) => navigate(`/resumes/${r.id}/edit`)}
        onDelete={(id) => deleteResumeMutation.mutateAsync(id)}
        beforePdfAction={(r) => {
          if (!r.portfolio_id) {
            showError(
              'This resume has no associated portfolio. Please update the resume with a valid portfolio first.'
            );
            openPortfolioDialog(r.id);
            return false;
          }
          return true;
        }}
        onPreviewPdf={async (r) =>
          resolvePdfBlob(await getResumePdf(r.id), () => downloadResumePdf(r.id))
        }
        onDownloadPdf={(r) => downloadResumePdf(r.id)}
        getPdfFilename={(r) => (r.title ? `${r.title}.pdf` : `resume-${r.id}.pdf`)}
        extraMenuItems={(r, closeMenu) => (
          <>
            <MenuItem
              onClick={() => {
                closeMenu();
                navigate(`/cover-letters/new?resumeId=${r.id}`);
              }}
            >
              <ListItemIcon>
                <CoverLetterIcon fontSize="small" />
              </ListItemIcon>
              Create Cover Letter
            </MenuItem>
            <MenuItem
              disabled={duplicateResumeMutation.isPending}
              onClick={() => {
                closeMenu();
                void duplicateResumeMutation.mutateAsync(r.id).catch(() => undefined);
              }}
            >
              <ListItemIcon>
                <DuplicateIcon fontSize="small" />
              </ListItemIcon>
              Duplicate
            </MenuItem>
            <MenuItem
              onClick={() => {
                closeMenu();
                navigate('/resumes/new', {
                  state: {
                    templateId: r.template_id,
                    jobTitle: getJobTitle(r) || undefined,
                    companyName: r.company_name || undefined,
                  },
                });
              }}
            >
              <ListItemIcon>
                <TailorIcon fontSize="small" />
              </ListItemIcon>
              Tailor for Another Role
            </MenuItem>
            <MenuItem
              onClick={() => {
                closeMenu();
                openPortfolioDialog(r.id);
              }}
            >
              <ListItemIcon>
                <LinkIcon fontSize="small" />
              </ListItemIcon>
              Attach Portfolio
            </MenuItem>
          </>
        )}
        deleteDialogTitle="Delete Resume"
        deleteDialogBody="Are you sure you want to delete this resume? This action cannot be undone."
        extraDialogs={
          <Dialog
            {...compactDialog}
            open={portfolioDialogOpen}
            onClose={() => setPortfolioDialogOpen(false)}
            maxWidth="sm"
          >
            <DialogTitle>Attach Portfolio to Resume</DialogTitle>
            <DialogContent>
              <DialogContentText sx={{ mb: 2 }}>
                Select a portfolio to attach to this resume. This is required for PDF access.
              </DialogContentText>
              {loadingPortfolios ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : availablePortfolios.length === 0 ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  You don&apos;t have any portfolios. Please create a portfolio first.
                </Alert>
              ) : (
                <FormControl fullWidth sx={{ mt: 1 }}>
                  <InputLabel id="portfolio-select-label">Portfolio</InputLabel>
                  <Select
                    labelId="portfolio-select-label"
                    value={selectedPortfolioId}
                    onChange={(e: SelectChangeEvent) => setSelectedPortfolioId(e.target.value)}
                    label="Portfolio"
                  >
                    {availablePortfolios.map(
                      (portfolio) =>
                        portfolio._id && (
                          <MenuItem key={portfolio._id} value={portfolio._id}>
                            Portfolio {portfolio._id.substring(0, 8)}...
                          </MenuItem>
                        )
                    )}
                  </Select>
                </FormControl>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setPortfolioDialogOpen(false)} disabled={updatingResume}>
                Cancel
              </Button>
              <Button
                onClick={() => void handleUpdatePortfolio()}
                disabled={updatingResume || availablePortfolios.length === 0}
                variant="contained"
                startIcon={updatingResume ? <CircularProgress size={16} /> : null}
              >
                {updatingResume ? 'Updating...' : 'Update Resume'}
              </Button>
            </DialogActions>
          </Dialog>
        }
      />
    </>
  );
};

export default ResumesPage;
