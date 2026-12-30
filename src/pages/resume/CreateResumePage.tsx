import {
  ArrowBack as ArrowBackIcon,
  RestartAlt as ResetIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { TabPanel } from '../../components/common/TabPanel';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { useToast } from '../../contexts/ToastContext';
import { useUserProfile } from '../../hooks/useUserProfile';
import { applicationKeys, coverLetterKeys, profileKeys, resumeKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { createApplication } from '../../services/applicationService';
import { createCoverLetter } from '../../services/coverLetterService';
import { updatePromptPreferences } from '../../services/profileService';
import { changeJob, followJob, type GenerationJob } from '../../services/resumeJobs';
import {
  createResume,
  extractJobDetails,
  type JobExtractionDetails,
} from '../../services/resumeService';
import type { CoverLetter, Profile, Resume, ResumeCreateRequest } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { ChickenNinja } from './ChickenNinja';

interface InlineLimits {
  selection_mode: 'dynamic' | 'manual';
  career_summary_min_words: number;
  career_summary_max_words: number;
  work_experience_max_jobs: number;
  work_experience_bullet_points_per_job: number;
  project_max_projects: number;
  project_bullet_points_per_project: number;
  skills_max_categories: number;
  skills_min_per_category: number;
  skills_max_per_category: number;
  education_max_entries: number;
  education_max_courses: number;
  awards_max_awards: number;
  publications_max_publications: number;
}

const DEFAULT_INLINE_LIMITS: InlineLimits = {
  selection_mode: 'dynamic',
  career_summary_min_words: 35,
  career_summary_max_words: 75,
  work_experience_max_jobs: 4,
  work_experience_bullet_points_per_job: 4,
  project_max_projects: 3,
  project_bullet_points_per_project: 3,
  skills_max_categories: 4,
  skills_min_per_category: 3,
  skills_max_per_category: 8,
  education_max_entries: 2,
  education_max_courses: 4,
  awards_max_awards: 3,
  publications_max_publications: 3,
};

const extractInlineLimits = (prefs?: Profile['prompt_preferences']): InlineLimits => ({
  selection_mode: prefs?.selection_mode ?? DEFAULT_INLINE_LIMITS.selection_mode,
  career_summary_min_words:
    prefs?.career_summary?.min_words ?? DEFAULT_INLINE_LIMITS.career_summary_min_words,
  career_summary_max_words:
    prefs?.career_summary?.max_words ?? DEFAULT_INLINE_LIMITS.career_summary_max_words,
  work_experience_max_jobs:
    prefs?.work_experience?.max_jobs ?? DEFAULT_INLINE_LIMITS.work_experience_max_jobs,
  work_experience_bullet_points_per_job:
    prefs?.work_experience?.bullet_points_per_job ??
    DEFAULT_INLINE_LIMITS.work_experience_bullet_points_per_job,
  project_max_projects: prefs?.project?.max_projects ?? DEFAULT_INLINE_LIMITS.project_max_projects,
  project_bullet_points_per_project:
    prefs?.project?.bullet_points_per_project ??
    DEFAULT_INLINE_LIMITS.project_bullet_points_per_project,
  skills_max_categories:
    prefs?.skills?.max_categories ?? DEFAULT_INLINE_LIMITS.skills_max_categories,
  skills_min_per_category:
    prefs?.skills?.min_per_category ?? DEFAULT_INLINE_LIMITS.skills_min_per_category,
  skills_max_per_category:
    prefs?.skills?.max_per_category ?? DEFAULT_INLINE_LIMITS.skills_max_per_category,
  education_max_entries:
    prefs?.education?.max_entries ?? DEFAULT_INLINE_LIMITS.education_max_entries,
  education_max_courses:
    prefs?.education?.max_courses ?? DEFAULT_INLINE_LIMITS.education_max_courses,
  awards_max_awards: prefs?.awards?.max_awards ?? DEFAULT_INLINE_LIMITS.awards_max_awards,
  publications_max_publications:
    prefs?.publications?.max_publications ?? DEFAULT_INLINE_LIMITS.publications_max_publications,
});

const buildPromptPreferencesPatch = (
  existing: Profile['prompt_preferences'] | undefined,
  limits: InlineLimits
): Partial<NonNullable<Profile['prompt_preferences']>> => ({
  ...existing,
  selection_mode: limits.selection_mode,
  career_summary: {
    min_words: limits.career_summary_min_words,
    max_words: limits.career_summary_max_words,
  },
  work_experience: {
    max_jobs: limits.work_experience_max_jobs,
    bullet_points_per_job: limits.work_experience_bullet_points_per_job,
  },
  project: {
    max_projects: limits.project_max_projects,
    bullet_points_per_project: limits.project_bullet_points_per_project,
  },
  skills: {
    max_categories: limits.skills_max_categories,
    min_per_category: limits.skills_min_per_category,
    max_per_category: limits.skills_max_per_category,
  },
  education: {
    max_entries: limits.education_max_entries,
    max_courses: limits.education_max_courses,
  },
  awards: {
    max_awards: limits.awards_max_awards,
  },
  publications: {
    max_publications: limits.publications_max_publications,
  },
});

type NumericLimitKey = Exclude<keyof InlineLimits, 'selection_mode'>;

const INLINE_LIMIT_GROUPS: Array<{
  title: string;
  fields: Array<{ name: NumericLimitKey; label: string; max: number }>;
}> = [
  {
    title: 'Career Summary',
    fields: [
      { name: 'career_summary_min_words', label: 'Min words', max: 100 },
      { name: 'career_summary_max_words', label: 'Max words', max: 500 },
    ],
  },
  {
    title: 'Work Experience',
    fields: [
      { name: 'work_experience_max_jobs', label: 'Max jobs', max: 10 },
      { name: 'work_experience_bullet_points_per_job', label: 'Bullets / job', max: 10 },
    ],
  },
  {
    title: 'Projects',
    fields: [
      { name: 'project_max_projects', label: 'Max projects', max: 10 },
      { name: 'project_bullet_points_per_project', label: 'Bullets / project', max: 10 },
    ],
  },
  {
    title: 'Skills',
    fields: [
      { name: 'skills_max_categories', label: 'Max categories', max: 10 },
      { name: 'skills_min_per_category', label: 'Min / group', max: 10 },
      { name: 'skills_max_per_category', label: 'Max / group', max: 20 },
    ],
  },
  {
    title: 'Education',
    fields: [
      { name: 'education_max_entries', label: 'Max entries', max: 5 },
      { name: 'education_max_courses', label: 'Max courses', max: 10 },
    ],
  },
  {
    title: 'Awards & Publications',
    fields: [
      { name: 'awards_max_awards', label: 'Max awards', max: 10 },
      { name: 'publications_max_publications', label: 'Max publications', max: 10 },
    ],
  },
];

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
  const [searchParams, setSearchParams] = useSearchParams();
  const { showSuccess, showError } = useToast();
  const locationState = (location.state as TailorLocationState | null) ?? null;

  const initialTemplateId = locationState?.templateId ?? searchParams.get('templateId') ?? '';
  const tailorJobTitle = locationState?.jobTitle ?? searchParams.get('jobTitle') ?? '';
  const tailorCompanyName = locationState?.companyName ?? searchParams.get('companyName') ?? '';

  const [templateId, setTemplateId] = useState(initialTemplateId);
  const [targetPages, setTargetPages] = useState<'auto' | 1 | 2>('auto');
  const [creating, setCreating] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const jobId = searchParams.get('job');
  const [progress, setProgress] = useState<GenerationJob | null>(null);
  const [gameJob, setGameJob] = useState<string | null>(null);
  const playing = !!jobId && gameJob === jobId;
  const [ready, setReady] = useState<{ job: string; resume: string } | null>(null);
  const readyId = ready?.job === jobId ? ready?.resume : undefined;
  const viewButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (readyId && playing) viewButton.current?.focus();
  }, [readyId, playing]);
  const [connection, setConnection] = useState(0);
  const [disconnected, setDisconnected] = useState(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const submitting = useRef(false);
  const following = Boolean(
    jobId &&
      !disconnected &&
      progress?.state !== 'completed' &&
      progress?.state !== 'failed' &&
      progress?.state !== 'cancelled'
  );
  const busy = creating || extracting || following;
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
  const [limits, setLimits] = useState<InlineLimits>(() =>
    extractInlineLimits(profile?.prompt_preferences)
  );
  const [limitsDirty, setLimitsDirty] = useState(false);
  const [savingLimits, setSavingLimits] = useState(false);

  useEffect(() => {
    if (profile?.prompt_preferences && !limitsDirty) {
      setLimits(extractInlineLimits(profile.prompt_preferences));
    }
  }, [profile?.prompt_preferences, limitsDirty]);

  const handleLimitChange = (field: NumericLimitKey, rawValue: string) => {
    const parsed = Math.max(0, Number.parseInt(rawValue || '0', 10) || 0);
    setLimits((prev) => ({ ...prev, [field]: parsed }));
    setLimitsDirty(true);
  };

  const handleSelectionModeChange = (
    _event: React.MouseEvent<HTMLElement>,
    next: 'dynamic' | 'manual' | null
  ) => {
    if (!next) return;
    setLimits((prev) => ({ ...prev, selection_mode: next }));
    setLimitsDirty(true);
  };

  const handleResetLimits = () => {
    setLimits(extractInlineLimits(profile?.prompt_preferences));
    setLimitsDirty(false);
  };

  const handleSaveLimits = async () => {
    setSavingLimits(true);
    try {
      await updatePromptPreferences(
        buildPromptPreferencesPatch(profile?.prompt_preferences, limits)
      );
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
      setLimitsDirty(false);
      showSuccess('Generation limits saved');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to save generation limits.'));
    } finally {
      setSavingLimits(false);
    }
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setExtractionError(null);
  };

  const handleExtractJobDetails = async () => {
    if (!jobDescriptionUrl) {
      setExtractionError('Please enter a Job Posting URL.');
      return;
    }
    setExtracting(true);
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
      setExtracting(false);
    }
  };

  const finishJob = useEffectEvent(async (createdResume: Resume, id: string) => {
    const kit = sessionStorage.getItem('kit-' + id) === '1';
    sessionStorage.removeItem('kit-' + id);
    setCreating(true);
    const finish = () => {
      if (gameJob === id) setReady({ job: id, resume: createdResume.id });
      else navigate(`/resumes/${createdResume.id}`, { replace: true });
    };
    if (kit && !playing) {
      setSearchParams({}, { replace: true });
      setProgress(null);
    }
    try {
      if (createdResume?.id) {
        queryClient.setQueryData(resumeKeys.detail(createdResume.id), createdResume);
      }
      await queryClient.invalidateQueries({ queryKey: resumeKeys.all });

      if (!kit) {
        if (!playing) showSuccess('Resume ready!');
        finish();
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
        if (playing) setSearchParams({}, { replace: true });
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
          job_url: createdResume.job_description_url ?? null,
          status: 'saved',
          resume_id: createdResume.id,
          cover_letter_id: createdCoverLetter.id,
        });
        await queryClient.invalidateQueries({ queryKey: applicationKeys.all });
      } catch (appErr: unknown) {
        const appMsg = extractApiErrorMessage(appErr, 'Failed to track application.');
        if (playing) setSearchParams({}, { replace: true });
        setPartialResult({
          resumeId: createdResume.id,
          coverLetterId: createdCoverLetter.id,
          message: `Resume and cover letter created, but application tracking failed: ${appMsg}`,
        });
        return;
      }

      showSuccess('Apply Kit created: resume, cover letter, and application tracked!');
      finish();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not load the completed resume.'));
    } finally {
      setCreating(false);
      setApplyKitStatus(null);
    }
  });

  useEffect(() => {
    if (!jobId) return;
    setGameJob((previous) => (previous === jobId ? previous : null));
    if (connection > 0) setError(null);
    const controller = new AbortController();
    setDisconnected(false);
    followJob(jobId, setProgress, controller.signal)
      .then((resume) => {
        if (resume && !controller.signal.aborted) return finishJob(resume, jobId);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setDisconnected(true);
          setError(
            extractApiErrorMessage(err, 'Unable to follow this job. Reconnect to see the result.')
          );
        }
      });
    return () => controller.abort();
  }, [jobId, connection]);

  const controlJob = async (action: 'retry' | 'cancel' | 'reconnect') => {
    if (!jobId) return;
    if (action === 'cancel' && !window.confirm('Cancel this resume generation?')) return;
    setError(null);
    try {
      if (action !== 'reconnect') setProgress(await changeJob(jobId, action));
      if (action !== 'cancel') setConnection((n) => n + 1);
      else sessionStorage.removeItem('kit-' + jobId);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not update this job.'));
    }
  };

  const handleCreateResume = async () => {
    if (submitting.current || busy) return;
    submitting.current = true;
    setCreating(true);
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

      if (limitsDirty) {
        setApplyKitStatus(applyKit ? 'Saving tweaked generation limits...' : null);
        await updatePromptPreferences(
          buildPromptPreferencesPatch(profile?.prompt_preferences, limits)
        );
        await queryClient.invalidateQueries({ queryKey: profileKeys.all });
        setLimitsDirty(false);
      }

      setApplyKitStatus(
        targetPages === 'auto'
          ? 'Tailoring resume and compiling PDF...'
          : `Tailoring & fitting resume to ${targetPages} page${targetPages === 1 ? '' : 's'}...`
      );
      const resumeData: ResumeCreateRequest = {
        job_description: jobDescToUse,
        ...(tabValue === 1 && trimmedUrl ? { job_description_url: trimmedUrl } : {}),
        ...(templateId ? { template_id: templateId } : {}),
        ...(targetPages !== 'auto' ? { target_pages: targetPages } : {}),
      };

      const payload = JSON.stringify(resumeData);
      if (submission.current?.payload !== payload)
        submission.current = { payload, key: crypto.randomUUID() };
      const job = await createResume(resumeData, submission.current.key);
      submission.current = null;
      if (applyKit) sessionStorage.setItem('kit-' + job.job_id, '1');
      setProgress(job);
      setDisconnected(false);
      setSearchParams({ job: job.job_id }, { replace: true });
    } catch (err: unknown) {
      const errorMsg = extractApiErrorMessage(err, 'Failed to create resume. Please try again.');
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      submitting.current = false;
      setCreating(false);
      setApplyKitStatus(null);
    }
  };

  const handleEditPreferences = () => {
    navigate('/settings/ai-preferences');
  };

  const viewResume = () => {
    if (readyId) navigate(`/resumes/${readyId}`, { replace: true });
  };
  const back = (
    <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/resumes')} sx={{ mb: 1 }}>
      Back to resumes
    </Button>
  );
  if (jobId)
    return (
      <Box sx={{ maxWidth: 960, mx: 'auto' }}>
        {back}
        {!playing && (
          <ViewPageHeader
            title="Resume progress"
            description="Follow the job here or return from your resumes list."
          />
        )}
        {error && <Alert severity="error">{error}</Alert>}
        {readyId ? (
          <Paper variant="outlined" sx={{ p: 2, mb: 2, borderColor: 'success.main' }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
            >
              <Typography role="status" variant="h6">
                Your resume is ready
              </Typography>
              <Button variant="contained" ref={viewButton} onClick={viewResume}>
                View my résumé
              </Button>
            </Stack>
          </Paper>
        ) : (
          <Alert
            sx={{ mb: 2, alignItems: 'center' }}
            icon={following ? <CircularProgress size={18} /> : undefined}
            severity={progress?.state === 'failed' || disconnected ? 'warning' : 'info'}
            action={
              disconnected ? (
                <Button onClick={() => controlJob('reconnect')}>Reconnect</Button>
              ) : progress?.state === 'failed' && progress.retryable ? (
                <Button onClick={() => controlJob('retry')}>Retry</Button>
              ) : following &&
                progress?.state !== 'finalizing' &&
                progress?.state !== 'completed' ? (
                <Button onClick={() => controlJob('cancel')}>Cancel</Button>
              ) : null
            }
          >
            <Typography role="status" aria-live="polite">
              {disconnected
                ? 'Progress interrupted'
                : (applyKitStatus ?? progress?.message ?? 'Connecting to generation job…')}
            </Typography>
            {following && !playing && (
              <Typography variant="body2">
                If the selected model is unavailable, Yarba automatically tries another model.
                Generation continues if you leave. Return to this link to see the result.
              </Typography>
            )}
          </Alert>
        )}
        {((progress?.job_id === jobId && (following || progress.state === 'completed')) ||
          playing) && (
          <ChickenNinja
            key={jobId}
            open={playing}
            paused={!following}
            completed={progress?.state === 'completed'}
            onOpen={() => setGameJob(jobId)}
            onClose={() => setGameJob(null)}
          />
        )}
      </Box>
    );
  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      {back}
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
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{
            mb: 2.5,
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
          }}
        >
          <Box>
            <FormControlLabel
              control={
                <Switch
                  checked={applyKit}
                  onChange={(e) => setApplyKit(e.target.checked)}
                  disabled={busy}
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
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'flex-start', sm: 'flex-end' },
              gap: 0.5,
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                Target length
              </Typography>
              <ToggleButtonGroup
                value={targetPages}
                exclusive
                size="small"
                disabled={busy}
                aria-label="Target resume page length"
                onChange={(_e, nextValue: 'auto' | 1 | 2 | null) => {
                  if (nextValue !== null) {
                    setTargetPages(nextValue);
                  }
                }}
              >
                <ToggleButton value="auto" sx={{ px: 1.5, textTransform: 'none' }}>
                  Auto
                </ToggleButton>
                <ToggleButton value={1} sx={{ px: 1.5, textTransform: 'none' }}>
                  1 Page
                </ToggleButton>
                <ToggleButton value={2} sx={{ px: 1.5, textTransform: 'none' }}>
                  2 Pages
                </ToggleButton>
              </ToggleButtonGroup>
            </Stack>
            {targetPages !== 'auto' && (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Compiles, measures PDF length, and adjusts content to fit cleanly.
              </Typography>
            )}
          </Box>
        </Stack>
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
            <Tab label="Job Description" id="resume-creation-tab-0" disabled={busy} />
            <Tab label="Job URL" id="resume-creation-tab-1" disabled={busy} />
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
            disabled={busy}
          />
          <Box sx={{ mt: 3, mb: 2 }}>
            <Button
              variant="contained"
              color="primary"
              fullWidth
              size="large"
              onClick={handleCreateResume}
              disabled={busy || !jobDescription.trim()}
              startIcon={creating ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {creating
                ? (applyKitStatus ?? 'Creating resume...')
                : applyKit
                  ? 'Create Apply Kit'
                  : 'Create Resume'}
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
                disabled={busy}
              />
              <Stack spacing={1.5} sx={{ mt: 3, mb: 2 }}>
                {applyKit && (
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    size="large"
                    onClick={handleCreateResume}
                    disabled={busy || !jobDescriptionUrl.trim()}
                    startIcon={
                      creating ? <CircularProgress size={18} color="inherit" /> : undefined
                    }
                  >
                    {creating
                      ? (applyKitStatus ?? 'Creating Apply Kit...')
                      : 'Create Apply Kit from URL'}
                  </Button>
                )}
                <Button
                  variant={applyKit ? 'outlined' : 'contained'}
                  color="secondary"
                  fullWidth
                  size="large"
                  onClick={handleExtractJobDetails}
                  disabled={busy || !jobDescriptionUrl.trim()}
                  startIcon={
                    extracting ? <CircularProgress size={18} color="inherit" /> : undefined
                  }
                >
                  {extracting ? 'Extracting job details...' : 'Extract Job Details'}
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
                <ReactMarkdown>{extractedJobDetails?.description ?? ''}</ReactMarkdown>
              </Paper>

              <Box sx={{ mt: 3, mb: 2 }}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  size="large"
                  onClick={handleCreateResume}
                  disabled={busy}
                  startIcon={creating ? <CircularProgress size={18} color="inherit" /> : undefined}
                >
                  {creating
                    ? (applyKitStatus ?? 'Creating resume...')
                    : applyKit
                      ? 'Create Apply Kit with this Description'
                      : 'Create Resume with this Description'}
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
                  disabled={busy}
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
                  disabled={busy}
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

      <Card
        variant="outlined"
        sx={{
          mb: 3,
          borderRadius: 2.5,
          opacity: busy ? 0.6 : 1,
          pointerEvents: busy ? 'none' : 'auto',
          transition: 'opacity 150ms ease',
        }}
      >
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
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
              <Typography variant="h6">Generation Limits</Typography>
              {limits.selection_mode === 'dynamic' && (
                <Chip label="Dynamic" size="small" color="primary" variant="outlined" />
              )}
              {limitsDirty && <Chip label="Modified" size="small" color="warning" />}
            </Box>
            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: 'wrap', alignItems: 'center' }}
            >
              <ToggleButtonGroup
                exclusive
                size="small"
                value={limits.selection_mode}
                onChange={handleSelectionModeChange}
                aria-label="Resume selection mode"
              >
                <ToggleButton value="dynamic">Dynamic (Auto)</ToggleButton>
                <ToggleButton value="manual">Manual Limits</ToggleButton>
              </ToggleButtonGroup>
              {limitsDirty && (
                <>
                  <Button
                    variant="text"
                    size="small"
                    startIcon={<ResetIcon />}
                    onClick={handleResetLimits}
                    disabled={savingLimits}
                  >
                    Reset
                  </Button>
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleSaveLimits}
                    disabled={savingLimits}
                  >
                    {savingLimits ? 'Saving...' : 'Save limits'}
                  </Button>
                </>
              )}
              <Button
                variant="outlined"
                startIcon={<SettingsIcon />}
                onClick={handleEditPreferences}
                size="small"
              >
                All AI Settings
              </Button>
            </Stack>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            {limits.selection_mode === 'dynamic'
              ? 'Dynamic mode lets AI pick the strongest roles, projects, publications, and bullet points from your full portfolio to match the job description and target page length.'
              : 'Manual mode enforces the exact per-section item and bullet caps below—any edits are automatically applied when you create this resume.'}
          </Typography>
          <Divider sx={{ mb: 2.5 }} />

          {profileLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : limits.selection_mode === 'dynamic' ? (
            <Alert severity="info" variant="outlined">
              No hardcoded per-section caps active. Switch to <strong>Manual Limits</strong> above
              if you want exact counts per section.
            </Alert>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
                gap: 2,
              }}
            >
              {INLINE_LIMIT_GROUPS.map((group) => (
                <Paper
                  key={group.title}
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default' }}
                >
                  <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                    {group.title}
                  </Typography>
                  <Grid container spacing={1.25}>
                    {group.fields.map((field) => (
                      <Grid
                        size={{ xs: 12, sm: group.fields.length === 3 ? 4 : 6 }}
                        key={field.name}
                      >
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label={field.label}
                          value={limits[field.name]}
                          onChange={(e) => handleLimitChange(field.name, e.target.value)}
                          slotProps={{ htmlInput: { min: 0, max: field.max } }}
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Paper>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default CreateResumePage;
