import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import { useApplicationMutations } from '../../hooks/useApplications';
import { useResumesForSelection } from '../../hooks/useResumes';
import {
  type ApplicationStatus,
  type JobApplication,
  MANUAL_APPLICATION_STATUSES,
} from '../../types/application';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { safeExternalHref } from '../../utils/openUrl';
import { useCompactDialogProps } from '../common/useCompactDialog';

export interface TrackApplicationInitialValues {
  company_name?: string | null;
  job_title?: string | null;
  job_url?: string | null;
  status?: ApplicationStatus;
  resume_id?: string | null;
  cover_letter_id?: string | null;
  notes?: string | null;
}

interface TrackApplicationDialogProps {
  open: boolean;
  onClose: () => void;
  initialValues?: TrackApplicationInitialValues;
  onCreated?: (application: JobApplication) => void;
}

const formatStatusLabel = (status: string): string =>
  status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const TrackApplicationDialog: React.FC<TrackApplicationDialogProps> = ({
  open,
  onClose,
  initialValues,
  onCreated,
}) => {
  const { showSuccess } = useToast();
  const compactDialog = useCompactDialogProps();
  const { createMutation } = useApplicationMutations();
  const { data: resumesSelection } = useResumesForSelection();

  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('applied');
  const [resumeId, setResumeId] = useState('');
  const [coverLetterId, setCoverLetterId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCompanyName(initialValues?.company_name ?? '');
    setJobTitle(initialValues?.job_title ?? '');
    setJobUrl(initialValues?.job_url ?? '');
    setStatus(initialValues?.status ?? 'applied');
    setResumeId(initialValues?.resume_id ?? '');
    setCoverLetterId(initialValues?.cover_letter_id ?? '');
    setNotes(initialValues?.notes ?? '');
    setError(null);
  }, [open, initialValues]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCompany = companyName.trim();
    const trimmedTitle = jobTitle.trim();
    const trimmedUrl = jobUrl.trim();
    const trimmedNotes = notes.trim();

    if (!trimmedCompany && !trimmedTitle) {
      setError('Please enter at least a company name or job title.');
      return;
    }

    if (trimmedUrl && !safeExternalHref(trimmedUrl)) {
      setError('Job URL must be a valid http(s) URL.');
      return;
    }

    try {
      const created = await createMutation.mutateAsync({
        company_name: trimmedCompany || null,
        job_title: trimmedTitle || null,
        job_url: trimmedUrl || null,
        status,
        resume_id: resumeId || null,
        cover_letter_id: coverLetterId || null,
        notes: trimmedNotes || null,
      });
      showSuccess('Application tracked');
      onCreated?.(created);
      onClose();
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to track application.'));
    }
  };

  return (
    <Dialog
      {...compactDialog}
      open={open}
      onClose={createMutation.isPending ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Track Application</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Company Name"
              fullWidth
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Acme Corp"
              disabled={createMutation.isPending}
            />
            <TextField
              label="Job Title"
              fullWidth
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Backend Engineer"
              disabled={createMutation.isPending}
            />
            <TextField
              label="Job Posting URL"
              fullWidth
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://..."
              disabled={createMutation.isPending}
            />
            <FormControl fullWidth>
              <InputLabel id="track-application-status-label">Status</InputLabel>
              <Select
                labelId="track-application-status-label"
                value={status}
                label="Status"
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                disabled={createMutation.isPending}
              >
                {MANUAL_APPLICATION_STATUSES.map((value) => (
                  <MenuItem key={value} value={value}>
                    {formatStatusLabel(value)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel id="track-application-resume-label">Linked Resume (Optional)</InputLabel>
              <Select
                labelId="track-application-resume-label"
                value={resumeId}
                label="Linked Resume (Optional)"
                onChange={(e) => setResumeId(e.target.value)}
                disabled={createMutation.isPending}
              >
                <MenuItem value="">None</MenuItem>
                {(resumesSelection?.resumes ?? []).map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    {r.resume_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Notes"
              fullWidth
              multiline
              minRows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Recruiter contact, referral details, interview notes..."
              disabled={createMutation.isPending}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={createMutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={createMutation.isPending}
            startIcon={createMutation.isPending ? <CircularProgress size={16} /> : null}
          >
            {createMutation.isPending ? 'Saving...' : 'Save Application'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
