import { ArrowBack as ArrowBackIcon, Settings as SettingsIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { TabPanel } from '../../components/common/TabPanel';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { useToast } from '../../contexts/ToastContext';
import { useUserProfile } from '../../hooks/useUserProfile';
import { applicationKeys, coverLetterKeys, resumeKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { createApplication } from '../../services/applicationService';
import { createCoverLetter } from '../../services/coverLetterService';
import {
  createResume,
  extractJobDetails,
  type JobExtractionDetails,
} from '../../services/resumeService';
import type { CoverLetter, ResumeCreateRequest } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const preferenceRowSx = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 1.5,
  flexWrap: 'wrap',
} as const;

const preferenceColumnSx = {
  display: 'flex',
  flexDirection: 'column',
  gap: 1,
  '& > .MuiBox-root > .MuiTypography-root:last-child': {
    minWidth: 0,
    textAlign: 'right',
  },
} as const;

interface TailorLocationState {
  templateId?: string;
  jobTitle?: string;
  companyName?: string;
}

interface ApplyKitPartialResult {
  resumeId?: string;
  coverLetterId?: string;
  message: string;
}

const CreateResumePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { showSuccess } = useToast();
  const locationState = (location.state as TailorLocationState | null) ?? null;

  const initialTemplateId = locationState?.templateId ?? searchParams.get('templateId') ?? '';
  const tailorJobTitle = locationState?.jobTitle ?? searchParams.get('jobTitle') ?? '';
  const tailorCompanyName = locationState?.companyName ?? searchParams.get('companyName') ?? '';

  const [templateId, setTemplateId] = useState(initialTemplateId);
  const [loading, setLoading] = useState(false);
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [jobDescription, setJobDescription] = useState('');
  const [jobDescriptionUrl, setJobDescriptionUrl] = useState('');
  const [extractedJobDetails, setExtractedJobDetails] = useState<JobExtractionDetails | null>(null);
  const [isJobExtracted, setIsJobExtracted] = useState(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [applyKit, setApplyKit] = useState(false);
  const [applyKitStatus, setApplyKitStatus] = useState<string | null>(null);
  const [partialResult, setPartialResult] = useState<ApplyKitPartialResult | null>(null);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setExtractionError(null);
  };

  const handleExtractJobDetails = async () => {
    if (!jobDescriptionUrl) {
      setExtractionError('Please enter a Job Posting URL.');
      return;
    }
    setLoading(true);
    setError(null);
    setExtractionError(null);
    try {
      const details = await extractJobDetails(jobDescriptionUrl);
      setExtractedJobDetails(details);

      if (details.description && details.description.trim() !== '') {
        setJobDescription(details.description);
        setIsJobExtracted(true);
        showSuccess(
          'Job details extracted successfully! Review below or switch to "Job Description" tab to edit.'
        );
      } else {
        setIsJobExtracted(false);
        const errorMsg = `Successfully contacted URL, but could not extract a usable job description. ${details.title ? `Title found: ${details.title}.` : ''} Please try pasting the description manually or check the URL.`;
        setExtractionError(errorMsg);
      }
    } catch (err: unknown) {
      const errorMessage = extractApiErrorMessage(err, 'Failed to extract job details.');
      setExtractionError(errorMessage);
      setIsJobExtracted(false);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateResume = async () => {
    setLoading(true);
    setError(null);
    setExtractionError(null);
    setPartialResult(null);
    setApplyKitStatus(null);

    let jobDescToUse: string | undefined | null = null;
    const trimmedUrl = jobDescriptionUrl.trim();

    try {
      if (tabValue === 0) {
        jobDescToUse = jobDescription;
        if (!jobDescToUse || jobDescToUse.trim() === '') {
          setError('Please provide a job description.');
          return;
        }
      } else if (tabValue === 1) {
        if (isJobExtracted && extractedJobDetails?.description) {
          jobDescToUse = extractedJobDetails.description;
        } else if (applyKit && trimmedUrl) {
          setApplyKitStatus('Extracting job details...');
          const details = await extractJobDetails(trimmedUrl);
          setExtractedJobDetails(details);
          if (details.description && details.description.trim() !== '') {
            setJobDescription(details.description);
            setIsJobExtracted(true);
            jobDescToUse = details.description;
          } else {
            setIsJobExtracted(false);
            setExtractionError(
              `Successfully contacted URL, but could not extract a usable job description. ${details.title ? `Title found: ${details.title}.` : ''} Please try pasting the description manually.`
            );
            return;
          }
        } else {
          setError(
            'Extracted job description is not available. Please extract again or enter manually.'
          );
          return;
        }
      }

      if (!jobDescToUse || jobDescToUse.trim() === '') {
        setError('Job description is missing or empty.');
        return;
      }

      setApplyKitStatus(applyKit ? 'Creating tailored resume...' : null);
      const resumeData: ResumeCreateRequest = {
        job_description: jobDescToUse,
        ...(tabValue === 1 && trimmedUrl ? { job_description_url: trimmedUrl } : {}),
        ...(templateId ? { template_id: templateId } : {}),
      };

      const createdResume = await createResume(resumeData);
      if (createdResume?.id) {
        queryClient.setQueryData(resumeKeys.detail(createdResume.id), createdResume);
      }
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });

      if (!applyKit) {
        showSuccess('Resume created successfully!');
        if (createdResume?.id) {
          navigate(`/resumes/${createdResume.id}`);
        }
        return;
      }

      setApplyKitStatus('Generating matching cover letter...');
      let createdCoverLetter: CoverLetter;
      try {
        createdCoverLetter = await createCoverLetter({
          resume_id: createdResume.id,
          generate_pdf: true,
        });
        queryClient.setQueryData(coverLetterKeys.detail(createdCoverLetter.id), createdCoverLetter);
        await queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
      } catch (clErr: unknown) {
        const clMsg = extractApiErrorMessage(clErr, 'Failed to generate cover letter.');
        setPartialResult({
          resumeId: createdResume.id,
          message: `Resume created, but matching cover letter generation failed: ${clMsg}`,
        });
        return;
      }

      setApplyKitStatus('Tracking application...');
      try {
        await createApplication({
          company_name: createdResume.company_name ?? null,
          job_title: createdResume.job_title ?? null,
          job_url:
            createdResume.job_description_url ?? (tabValue === 1 && trimmedUrl ? trimmedUrl : null),
          status: 'saved',
          resume_id: createdResume.id,
          cover_letter_id: createdCoverLetter.id,
        });
        await queryClient.invalidateQueries({ queryKey: applicationKeys.all });
      } catch (appErr: unknown) {
        const appMsg = extractApiErrorMessage(appErr, 'Failed to track application.');
        setPartialResult({
          resumeId: createdResume.id,
          coverLetterId: createdCoverLetter.id,
          message: `Resume and cover letter created, but application tracking failed: ${appMsg}`,
        });
        return;
      }

      showSuccess('Apply Kit created: resume, cover letter, and application tracked!');
      navigate(`/resumes/${createdResume.id}`);
    } catch (err: unknown) {
      const errorMsg = extractApiErrorMessage(err, 'Failed to create resume. Please try again.');
      setError(errorMsg);
    } finally {
      setLoading(false);
      setApplyKitStatus(null);
    }
  };

  const handleEditPreferences = () => {
    navigate('/settings/ai-preferences');
  };

  return (
    <Container
      maxWidth="md"
      sx={{
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/resumes')} sx={{ mb: 1 }}>
        Back to resumes
      </Button>
      <ViewPageHeader
        title="Create a tailored resume"
        description="Paste a job description or extract one from a public job URL. Yarba will use your portfolio and settings to tailor the result."
      />
      {(templateId || tailorJobTitle || tailorCompanyName) && (
        <Alert
          severity="info"
          sx={{ mb: 2 }}
          action={
            templateId ? (
              <Button color="inherit" size="small" onClick={() => setTemplateId('')}>
                Use default template
              </Button>
            ) : undefined
          }
        >
          Tailoring for a new role
          {tailorJobTitle ? ` (previous role: ${tailorJobTitle}` : ''}
          {tailorJobTitle && tailorCompanyName ? ` at ${tailorCompanyName}` : ''}
          {tailorJobTitle ? ')' : ''}
          {templateId ? ` using template "${templateId}"` : ''}.
        </Alert>
      )}
      <Paper
        elevation={3}
        sx={{
          p: { xs: 2, sm: 3, md: 4 },
          mb: 3,
          borderRadius: 2,
        }}
      >
        <Box sx={{ mb: 2 }}>
          <FormControlLabel
            control={
              <Switch
                checked={applyKit}
                onChange={(e) => setApplyKit(e.target.checked)}
                disabled={loading}
              />
            }
            label="Apply Kit: Also generate matching Cover Letter & track Application"
          />
          {applyKitStatus && (
            <Typography variant="body2" sx={{ color: 'primary.main', mt: 0.5 }}>
              {applyKitStatus}
            </Typography>
          )}
        </Box>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 1 }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="resume creation tabs"
            variant="fullWidth"
            sx={{
              minHeight: 48,
              '& .MuiTab-root': { minHeight: 48, minWidth: 0, px: 1 },
            }}
          >
            <Tab label="Job Description" id="resume-creation-tab-0" />
            <Tab label="Job URL" id="resume-creation-tab-1" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0} idPrefix="resume-creation" pt={1}>
          <TextField
            label="Job Description"
            multiline
            rows={8}
            fullWidth
            value={jobDescription}
            onChange={(e) => {
              setJobDescription(e.target.value);
              if (isJobExtracted) {
                setIsJobExtracted(false);
                setExtractedJobDetails(null);
              }
            }}
            placeholder="Paste the job description here, or extract it from a URL in the 'Job URL' tab."
            variant="outlined"
            margin="normal"
          />
          <Box sx={{ mt: 3, mb: 2 }}>
            <Button
              variant="contained"
              color="primary"
              fullWidth
              size="large"
              onClick={handleCreateResume}
              disabled={loading || !jobDescription.trim()}
            >
              {loading && tabValue === 0 ? (
                <CircularProgress size={24} />
              ) : applyKit ? (
                'Create Apply Kit'
              ) : (
                'Create Resume'
              )}
            </Button>
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1} idPrefix="resume-creation" pt={1}>
          {!isJobExtracted ? (
            <>
              <TextField
                label="Job Posting URL"
                fullWidth
                value={jobDescriptionUrl}
                onChange={(e) => setJobDescriptionUrl(e.target.value)}
                placeholder="Enter the URL of the job posting..."
                variant="outlined"
                margin="normal"
                helperText="We'll try to extract the job description from this URL."
                disabled={loading}
              />
              <Stack spacing={1.5} sx={{ mt: 3, mb: 2 }}>
                {applyKit && (
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    size="large"
                    onClick={handleCreateResume}
                    disabled={loading || !jobDescriptionUrl.trim()}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Create Apply Kit from URL'}
                  </Button>
                )}
                <Button
                  variant={applyKit ? 'outlined' : 'contained'}
                  color="secondary"
                  fullWidth
                  size="large"
                  onClick={handleExtractJobDetails}
                  disabled={loading || !jobDescriptionUrl.trim()}
                >
                  {loading && !extractionError ? (
                    <CircularProgress size={24} />
                  ) : (
                    'Extract Job Details'
                  )}
                </Button>
              </Stack>
              {extractionError && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  {extractionError}
                </Alert>
              )}
            </>
          ) : (
            <>
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                Extracted Job Details
              </Typography>
              {extractedJobDetails?.title && (
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Title:</strong> {extractedJobDetails.title}
                </Typography>
              )}
              <Paper
                elevation={1}
                sx={{
                  p: 2,
                  my: 2,
                  maxHeight: '300px',
                  overflowY: 'auto',
                  backgroundColor: 'grey.50',
                  border: 1,
                  borderColor: 'divider',
                }}
              >
                <ReactMarkdown>{extractedJobDetails!.description!}</ReactMarkdown>
              </Paper>

              <Box sx={{ mt: 3, mb: 2 }}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  size="large"
                  onClick={handleCreateResume}
                  disabled={loading}
                >
                  {loading && tabValue === 1 ? (
                    <CircularProgress size={24} />
                  ) : applyKit ? (
                    'Create Apply Kit with this Description'
                  ) : (
                    'Create Resume with this Description'
                  )}
                </Button>
              </Box>

              <Box
                sx={{
                  mt: 1,
                  mb: 2,
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: 2,
                }}
              >
                <Button
                  variant="outlined"
                  color="secondary"
                  fullWidth
                  onClick={() => {
                    setIsJobExtracted(false);
                    setExtractedJobDetails(null);
                    setJobDescription('');
                    setJobDescriptionUrl('');
                    setExtractionError(null);
                  }}
                  disabled={loading}
                >
                  Extract Different URL
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  fullWidth
                  onClick={() => {
                    setTabValue(0);
                  }}
                  disabled={loading}
                >
                  Edit Manually
                </Button>
              </Box>
            </>
          )}
        </TabPanel>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {partialResult && (
        <Alert
          severity="warning"
          sx={{ mt: 2 }}
          action={
            <Stack direction="row" spacing={1}>
              {partialResult.resumeId && (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => navigate(`/resumes/${partialResult.resumeId}`)}
                >
                  View Resume
                </Button>
              )}
              {partialResult.coverLetterId ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => navigate(`/cover-letters/${partialResult.coverLetterId}`)}
                >
                  View Cover Letter
                </Button>
              ) : (
                partialResult.resumeId && (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() =>
                      navigate(`/cover-letters/new?resumeId=${partialResult.resumeId}`)
                    }
                  >
                    Create Cover Letter
                  </Button>
                )
              )}
            </Stack>
          }
        >
          {partialResult.message}
        </Alert>
      )}

      {!loading && (
        <Card elevation={1} sx={{ mb: 3, borderRadius: 2 }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                gap: 1.5,
                mb: 2,
              }}
            >
              <Typography variant="h6">Resume Preferences</Typography>
              <Button
                variant="outlined"
                startIcon={<SettingsIcon />}
                onClick={handleEditPreferences}
                size="small"
                sx={{ alignSelf: { xs: 'stretch', sm: 'auto' } }}
              >
                Edit Preferences
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />

            {profileLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <Box
                sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}
              >
                <Box>
                  <Typography variant="subtitle2" gutterBottom color="primary">
                    Content Limits
                  </Typography>

                  <Box sx={preferenceColumnSx}>
                    {[
                      {
                        label: 'Career Summary:',
                        value: `${profile?.prompt_preferences?.career_summary?.min_words || 'Not set'} - ${profile?.prompt_preferences?.career_summary?.max_words || 'Not set'} words`,
                      },
                      {
                        label: 'Work Experience:',
                        value: `Max ${profile?.prompt_preferences?.work_experience?.max_jobs || 'Not set'} jobs, ${profile?.prompt_preferences?.work_experience?.bullet_points_per_job || 'Not set'} bullets each`,
                      },
                      {
                        label: 'Projects:',
                        value: `Max ${profile?.prompt_preferences?.project?.max_projects || 'Not set'} projects, ${profile?.prompt_preferences?.project?.bullet_points_per_project || 'Not set'} bullets each`,
                      },
                      {
                        label: 'Skills:',
                        value: `${profile?.prompt_preferences?.skills?.max_categories || 'Not set'} categories, ${profile?.prompt_preferences?.skills?.min_per_category || 'Not set'}-${profile?.prompt_preferences?.skills?.max_per_category || 'Not set'} skills each`,
                      },
                      {
                        label: 'Education:',
                        value: `Max ${profile?.prompt_preferences?.education?.max_entries || 'Not set'} entries, ${profile?.prompt_preferences?.education?.max_courses || 'Not set'} courses`,
                      },
                      {
                        label: 'Awards:',
                        value: `Max ${profile?.prompt_preferences?.awards?.max_awards || 'Not set'} awards`,
                      },
                      {
                        label: 'Publications:',
                        value: `Max ${profile?.prompt_preferences?.publications?.max_publications || 'Not set'} publications`,
                      },
                      {
                        label: 'Cover Letter:',
                        value: `${profile?.prompt_preferences?.cover_letter?.paragraphs || 'Not set'} paragraphs, age ${profile?.prompt_preferences?.cover_letter?.target_age || 'Not set'}`,
                      },
                    ].map(({ label, value }) => (
                      <Box key={label} sx={preferenceRowSx}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          {label}
                        </Typography>
                        <Typography variant="body2">{value}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>

                <Box>
                  <Typography variant="subtitle2" gutterBottom color="primary">
                    System Settings
                  </Typography>

                  <Box sx={preferenceColumnSx}>
                    <Box sx={preferenceRowSx}>
                      <Typography
                        variant="body2"
                        sx={{
                          color: 'text.secondary',
                        }}
                      >
                        Security Check:
                      </Typography>
                      <Typography variant="body2">
                        {profile?.system_preferences?.features?.check_clearance
                          ? 'Enabled'
                          : 'Disabled'}
                      </Typography>
                    </Box>

                    <Box sx={preferenceRowSx}>
                      <Typography
                        variant="body2"
                        sx={{
                          color: 'text.secondary',
                        }}
                      >
                        Model:
                      </Typography>
                      <Typography variant="body2">
                        {profile?.system_preferences?.llm?.model_name || 'Not set'} (Temperature:{' '}
                        {profile?.system_preferences?.llm?.temperature || 'Default'})
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </Container>
  );
};

export default CreateResumePage;
