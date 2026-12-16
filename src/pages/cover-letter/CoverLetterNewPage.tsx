import {
  Close as CloseIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormHelperText,
  IconButton,
  InputAdornment,
  InputLabel,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCompactDialogProps } from '../../components/common/useCompactDialog';
import { useResumesForSelection } from '../../hooks/useResumes';
import { coverLetterKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { createCoverLetter } from '../../services/coverLetterService';
import { touchTargetSx } from '../../theme/mobileUi';
import type { ResumeForSelection } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const CoverLetterNewPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedResumeId = searchParams.get('resumeId') ?? '';
  const preselectedAppliedRef = useRef(false);
  const compactDialog = useCompactDialogProps();

  // State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    data: resumesData,
    isLoading: resumesLoading,
    isError: resumesIsError,
    refetch: refetchResumes,
  } = useResumesForSelection('updated_desc');
  const resumes = resumesData?.resumes ?? [];
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');
  const [selectedResume, setSelectedResume] = useState<ResumeForSelection | null>(null);
  const generatePdf = true;
  const [errors, setErrors] = useState<{
    resumeId?: string;
  }>({});

  // State for the modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalSearchTerm, setModalSearchTerm] = useState('');
  const [modalSortBy, setModalSortBy] = useState('updated_desc');

  const {
    data: modalResumesData,
    isLoading: modalLoading,
    isError: modalIsError,
    error: modalQueryError,
  } = useResumesForSelection(modalSortBy);

  const modalResumes = React.useMemo(() => {
    const items = modalResumesData?.resumes ?? [];
    if (!modalSearchTerm) {
      return items;
    }
    return items.filter((r) => r.resume_name.toLowerCase().includes(modalSearchTerm.toLowerCase()));
  }, [modalResumesData?.resumes, modalSearchTerm]);

  const modalError =
    modalIsError && modalQueryError
      ? modalQueryError instanceof Error
        ? modalQueryError.message
        : 'Failed to load resumes.'
      : null;

  useEffect(() => {
    if (resumesIsError) {
      setError('Failed to load resumes. Please try again.');
    } else if (error === 'Failed to load resumes. Please try again.') {
      setError(null);
    }
  }, [resumesIsError, error]);

  useEffect(() => {
    if (!preselectedResumeId || preselectedAppliedRef.current || selectedResumeId) {
      return;
    }
    const matchedResume = resumes.find((resume) => resume.id === preselectedResumeId);
    if (matchedResume) {
      preselectedAppliedRef.current = true;
      setSelectedResumeId(matchedResume.id);
      setSelectedResume(matchedResume);
      setErrors((prev) => ({ ...prev, resumeId: undefined }));
    }
  }, [preselectedResumeId, resumes, selectedResumeId]);

  const validateForm = (): boolean => {
    const newErrors: { resumeId?: string } = {};

    if (!selectedResumeId) {
      newErrors.resumeId = 'Please select a resume using the button above.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create the request based on the API specification
      const coverLetterData = {
        resume_id: selectedResumeId,
        generate_pdf: generatePdf,
      };

      const newCoverLetter = await createCoverLetter(coverLetterData);
      queryClient.setQueryData(coverLetterKeys.detail(newCoverLetter.id), newCoverLetter);
      await queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });

      // Navigate to the cover letter view page
      navigate(`/cover-letters/${newCoverLetter.id}`);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to create cover letter. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/cover-letters');
  };

  // Handle selection from the modal
  const handleSelectResumeFromModal = (resume: ResumeForSelection) => {
    setSelectedResume(resume);
    setSelectedResumeId(resume.id);
    setIsModalOpen(false); // Close modal on selection
    setModalSearchTerm(''); // Reset modal search
    if (errors.resumeId) {
      setErrors((prev) => ({ ...prev, resumeId: undefined })); // Clear validation error
    }
  };

  return (
    <Box sx={{ width: '100%', px: { xs: 2.5, sm: 3 }, pt: { xs: 2, sm: 3 }, pb: { xs: 3, sm: 4 } }}>
      <Paper elevation={3} sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
        <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
          Create New Cover Letter
        </Typography>

        <Divider sx={{ mb: 4 }} />

        {error && !resumesLoading && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            onClose={() => setError(null)}
            action={
              resumesIsError ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => refetchResumes()}
                  startIcon={<RefreshIcon />}
                >
                  Retry
                </Button>
              ) : undefined
            }
          >
            {error}
          </Alert>
        )}

        {resumesLoading && (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: '100px',
              mb: 3,
            }}
          >
            <CircularProgress />
            <Typography sx={{ ml: 2 }}>Loading Resumes...</Typography>
          </Box>
        )}

        {!resumesLoading && !error && resumes.length === 0 && (
          <Alert
            severity="info"
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" size="small" onClick={() => navigate('/resumes/new')}>
                Create resume
              </Button>
            }
          >
            A cover letter starts from a tailored resume. Create a resume for this role first, then
            return here.
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: resumesLoading || resumes.length === 0 ? 'none' : 'block' }}
        >
          <Typography variant="subtitle1" gutterBottom>
            Base your cover letter on an existing resume
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              marginBottom: '16px',
            }}
          >
            Select a resume to use as the basis for your cover letter. The job details, your
            profile, and portfolio information will be automatically extracted.
          </Typography>

          <FormControl fullWidth margin="normal" required error={!!errors.resumeId}>
            <InputLabel shrink htmlFor="selected-resume-display">
              Selected Resume
            </InputLabel>
            <Box
              id="selected-resume-display"
              sx={{
                p: 2,
                border: 1,
                borderColor: errors.resumeId ? 'error.main' : 'grey.400',
                borderRadius: 1,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                flexDirection: { xs: 'column', sm: 'row' },
                gap: 1.5,
                minHeight: '56px', // Match TextField height
                mt: 3, // Adjust margin to align with label
              }}
            >
              <Typography
                variant="body1"
                sx={{ color: selectedResume ? 'text.primary' : 'text.disabled' }}
              >
                {selectedResume ? selectedResume.resume_name : 'None selected'}
              </Typography>
              <Button
                variant="outlined"
                onClick={() => setIsModalOpen(true)}
                disabled={loading}
                size="small"
                sx={{ minHeight: 44, width: { xs: '100%', sm: 'auto' } }}
              >
                Select Resume
              </Button>
            </Box>
            {errors.resumeId && <FormHelperText>{errors.resumeId}</FormHelperText>}
          </FormControl>

          <Stack
            direction={{ xs: 'column-reverse', sm: 'row' }}
            spacing={2}
            sx={{
              justifyContent: 'flex-end',
              mt: 4,
              '& .MuiButton-root': { width: { xs: '100%', sm: 'auto' } },
            }}
          >
            <Button variant="outlined" color="secondary" onClick={handleCancel} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading || resumesLoading}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {loading ? 'Generating cover letter...' : 'Create Cover Letter'}
            </Button>
          </Stack>
        </Box>
      </Paper>

      {/* Resume Selection Modal */}
      <Dialog
        {...compactDialog}
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidth="sm"
      >
        <DialogTitle
          sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          Select Resume
          <IconButton
            onClick={() => setIsModalOpen(false)}
            aria-label="Close resume selection"
            sx={touchTargetSx}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mb: 2 }}>
            <TextField
              fullWidth
              placeholder="Search resumes..."
              variant="outlined"
              size="small"
              value={modalSearchTerm}
              onChange={(e) => setModalSearchTerm(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <FormControl size="small" fullWidth>
              <InputLabel>Sort By</InputLabel>
              <Select
                value={modalSortBy}
                label="Sort By"
                onChange={(e) => setModalSortBy(e.target.value)}
              >
                <MenuItem value="updated_desc">Last Updated (Newest)</MenuItem>
                <MenuItem value="updated_asc">Last Updated (Oldest)</MenuItem>
                <MenuItem value="created_desc">Date Created (Newest)</MenuItem>
                <MenuItem value="created_asc">Date Created (Oldest)</MenuItem>
                <MenuItem value="title_asc">Title (A-Z)</MenuItem>
                <MenuItem value="title_desc">Title (Z-A)</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {modalLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : modalError ? (
            <Alert severity="error">{modalError}</Alert>
          ) : (
            <List dense>
              {modalResumes.length > 0 ? (
                modalResumes.map((resume) => (
                  <ListItemButton
                    key={resume.id}
                    onClick={() => handleSelectResumeFromModal(resume)}
                  >
                    <ListItemText primary={resume.resume_name} />
                  </ListItemButton>
                ))
              ) : (
                <ListItem>
                  <ListItemText
                    primary={
                      modalSearchTerm ? 'No resumes match your search.' : 'No resumes found.'
                    }
                  />
                </ListItem>
              )}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CoverLetterNewPage;
