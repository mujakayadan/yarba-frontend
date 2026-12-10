import { Add as AddIcon, Link as LinkIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  Link,
  MenuItem,
  Pagination,
  Paper,
  Select,
  type SelectChangeEvent,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { TrackApplicationDialog } from '../../components/applications/TrackApplicationDialog';
import { MobileRecordCard, ResponsiveRecordList } from '../../components/common';
import { EmptyState } from '../../components/common/EmptyState';
import { PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { useToast } from '../../contexts/ToastContext';
import { useApplicationMutations, useApplications } from '../../hooks/useApplications';
import {
  type ApplicationStatus,
  AUTOMATION_APPLICATION_STATUSES,
  type JobApplication,
  MANUAL_APPLICATION_STATUSES,
} from '../../types/application';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';
import { safeExternalHref } from '../../utils/openUrl';

const PAGE_SIZE = 20;

const ALL_STATUSES = [...MANUAL_APPLICATION_STATUSES, ...AUTOMATION_APPLICATION_STATUSES] as const;

const formatStatus = (status: string) =>
  status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...ALL_STATUSES.map((status) => ({ value: status, label: formatStatus(status) })),
];

const getRowStatusOptions = (currentStatus: ApplicationStatus): ApplicationStatus[] => {
  const base: ApplicationStatus[] = [...MANUAL_APPLICATION_STATUSES];
  if (!base.includes(currentStatus)) {
    base.push(currentStatus);
  }
  return base;
};

const getApplicationNotes = (application: JobApplication): string => {
  if (typeof application.notes === 'string' && application.notes.trim()) {
    return application.notes;
  }
  const metaNotes = application.metadata?.notes;
  return typeof metaNotes === 'string' ? metaNotes : '';
};

const ApplicationsPage: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const listParams = useMemo(
    () => ({
      skip: (page - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
      status: statusFilter || undefined,
    }),
    [page, statusFilter]
  );

  const { data, isLoading, isFetching, isError } = useApplications(listParams);
  const { updateMutation } = useApplicationMutations();
  const applications = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleStatusChange = (event: SelectChangeEvent) => {
    setStatusFilter(event.target.value);
    setPage(1);
  };

  const handleInlineStatusUpdate = async (applicationId: string, nextStatus: ApplicationStatus) => {
    setUpdatingId(applicationId);
    try {
      await updateMutation.mutateAsync({
        id: applicationId,
        data: { status: nextStatus },
      });
      showSuccess('Application status updated');
    } catch (err: unknown) {
      showError(extractApiErrorMessage(err, 'Failed to update application status'));
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return <PageLoadingState />;
  }

  return (
    <Box sx={{ px: { xs: 2.5, sm: 3 }, pt: 2, pb: 3 }}>
      <ViewPageHeader
        title="Applications"
        description="Track job applications manually or monitor those prepared through Yarba automation agents."
        action={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setTrackDialogOpen(true)}
          >
            Track Application
          </Button>
        }
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel id="application-status-filter">Status</InputLabel>
          <Select
            labelId="application-status-filter"
            value={statusFilter}
            label="Status"
            onChange={handleStatusChange}
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <MenuItem key={option.value || 'all'} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {isError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          Failed to load applications. Please try again.
        </Alert>
      )}

      {applications.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Track applications manually or let automation agents log them when they prepare or submit."
          primaryAction={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setTrackDialogOpen(true)}
            >
              Track Application
            </Button>
          }
          secondaryAction={
            <Button component={RouterLink} to="/user/agent-tokens" variant="outlined">
              Set up agent access
            </Button>
          }
        />
      ) : (
        <ResponsiveRecordList
          cards={applications.map((application: JobApplication) => {
            const safeJobHref = safeExternalHref(application.job_url);
            const rowNotes = getApplicationNotes(application);
            const rowStatusOptions = getRowStatusOptions(application.status);
            return (
              <MobileRecordCard
                key={application.id}
                title={application.job_title || 'Untitled role'}
                subtitle={application.company_name || undefined}
                meta={`Updated ${formatDate(application.updated_at, { withTime: true })}`}
                actions={
                  safeJobHref ? (
                    <Button
                      size="small"
                      variant="outlined"
                      href={safeJobHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      startIcon={<LinkIcon />}
                    >
                      Open
                    </Button>
                  ) : undefined
                }
              >
                <Stack spacing={1} sx={{ mt: 1 }}>
                  <FormControl size="small" fullWidth>
                    <Select
                      aria-label={`Status for ${application.job_title || application.company_name || application.id}`}
                      value={application.status}
                      disabled={updatingId === application.id}
                      onChange={(e) =>
                        void handleInlineStatusUpdate(
                          application.id,
                          e.target.value as ApplicationStatus
                        )
                      }
                    >
                      {rowStatusOptions.map((statusOption) => (
                        <MenuItem key={statusOption} value={statusOption}>
                          {formatStatus(statusOption)}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  {rowNotes && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {rowNotes}
                    </Typography>
                  )}
                </Stack>
              </MobileRecordCard>
            );
          })}
          table={
            <Paper elevation={1}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Company</TableCell>
                      <TableCell>Job title</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Notes</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Updated</TableCell>
                      <TableCell align="right">Link</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {applications.map((application: JobApplication) => {
                      const safeJobHref = safeExternalHref(application.job_url);
                      const rowNotes = getApplicationNotes(application);
                      const rowStatusOptions = getRowStatusOptions(application.status);
                      return (
                        <TableRow key={application.id} hover>
                          <TableCell>{application.company_name || '—'}</TableCell>
                          <TableCell>{application.job_title || '—'}</TableCell>
                          <TableCell>
                            <Select
                              size="small"
                              aria-label={`Status for ${application.job_title || application.company_name || application.id}`}
                              value={application.status}
                              disabled={updatingId === application.id}
                              onChange={(e) =>
                                void handleInlineStatusUpdate(
                                  application.id,
                                  e.target.value as ApplicationStatus
                                )
                              }
                              sx={{ minWidth: 140 }}
                            >
                              {rowStatusOptions.map((statusOption) => (
                                <MenuItem key={statusOption} value={statusOption}>
                                  {formatStatus(statusOption)}
                                </MenuItem>
                              ))}
                            </Select>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 240 }}>
                            <Typography variant="body2" noWrap title={rowNotes || undefined}>
                              {rowNotes || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {formatDate(application.created_at, { withTime: true })}
                          </TableCell>
                          <TableCell>
                            {formatDate(application.updated_at, { withTime: true })}
                          </TableCell>
                          <TableCell align="right">
                            {safeJobHref ? (
                              <Link
                                href={safeJobHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                              >
                                <LinkIcon
                                  sx={{
                                    fontSize: 'small',
                                  }}
                                />
                                Open
                              </Link>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
              {isFetching && !isLoading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
                  <CircularProgress size={20} />
                </Box>
              )}
            </Paper>
          }
        />
      )}

      {total > PAGE_SIZE && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={pageCount}
            page={page}
            onChange={(_, value) => setPage(value)}
            color="primary"
          />
        </Box>
      )}

      <TrackApplicationDialog open={trackDialogOpen} onClose={() => setTrackDialogOpen(false)} />
    </Box>
  );
};

export default ApplicationsPage;
