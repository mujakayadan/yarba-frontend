import { Delete as DeleteIcon, Save as SaveIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useToast } from '../../../contexts/ToastContext';
import {
  useApplicationPreferences,
  useApplicationPreferencesMutations,
  useApplyCredentialsStatus,
  useDemographics,
} from '../../../hooks/useApplicationPreferences';
import type {
  Demographics,
  DisabilityStatus,
  GenderIdentity,
  LogisticsPreferences,
  VeteranStatus,
  WorkEligibility,
} from '../../../types/application';
import type { ProfileEditTabProps } from '../../../types/profileEdit';
import { extractApiErrorMessage } from '../../../utils/apiErrors';
import { EditSectionHeader } from './EditSectionHeader';

type TriState = '' | 'true' | 'false';
type ConfirmationAction =
  | 'grant-consent'
  | 'withdraw-consent'
  | 'delete-demographics'
  | 'delete-credentials';

const triStateToBool = (value: TriState): boolean | null =>
  value === 'true' ? true : value === 'false' ? false : null;

const boolToTriState = (value: boolean | null | undefined): TriState =>
  value === true ? 'true' : value === false ? 'false' : '';

const ELIGIBILITY_FIELDS: Array<{ key: keyof WorkEligibility; label: string }> = [
  { key: 'authorized_to_work', label: 'Authorized to work' },
  { key: 'requires_sponsorship', label: 'Requires sponsorship' },
  { key: 'over_18', label: 'Over 18' },
  { key: 'willing_to_relocate', label: 'Willing to relocate' },
];

const LOGISTICS_FIELDS: Array<{
  key: keyof LogisticsPreferences;
  label: string;
  placeholder?: string;
}> = [
  { key: 'desired_salary', label: 'Desired salary' },
  {
    key: 'earliest_start_date',
    label: 'Earliest start date',
    placeholder: 'e.g. 2026-07-01 or 2 weeks notice',
  },
  { key: 'notice_period', label: 'Notice period' },
  { key: 'referral_source', label: 'Referral source' },
];

const CONFIRMATION_META: Record<
  ConfirmationAction,
  { title: string; message: string; action: string }
> = {
  'grant-consent': {
    title: 'Enable demographic autofill?',
    message:
      'Yarba will store demographic answers encrypted and may share them only with agents that have the demographics scope.',
    action: 'Enable consent',
  },
  'withdraw-consent': {
    title: 'Withdraw demographic consent?',
    message:
      'Agents will stop receiving demographic answers. Existing stored answers are not deleted unless you remove them separately.',
    action: 'Withdraw consent',
  },
  'delete-demographics': {
    title: 'Delete demographic answers?',
    message: 'This permanently removes your stored demographic answers.',
    action: 'Delete answers',
  },
  'delete-credentials': {
    title: 'Remove careers-site password?',
    message: 'Application agents will no longer be able to use this saved password.',
    action: 'Remove password',
  },
};

const emptyDemographics = (): Demographics => ({
  gender: 'decline_to_answer',
  race_ethnicity: [],
  veteran_status: 'decline_to_answer',
  disability_status: 'decline_to_answer',
});

export const ApplicationPreferencesEditTab: React.FC<ProfileEditTabProps> = () => {
  const { showSuccess, showError } = useToast();
  const {
    data: preferences,
    isLoading,
    isError,
    refetch: refetchPreferences,
  } = useApplicationPreferences();
  const consented = preferences?.demographic_consent.consented ?? false;
  const { data: demographicsData } = useDemographics(consented);
  const { data: applyCredentialsStatus } = useApplyCredentialsStatus();
  const {
    updatePreferencesMutation,
    updateConsentMutation,
    updateDemographicsMutation,
    deleteDemographicsMutation,
    updateApplyCredentialsMutation,
    deleteApplyCredentialsMutation,
  } = useApplicationPreferencesMutations();

  const [workEligibility, setWorkEligibility] = useState<WorkEligibility>({
    authorized_to_work: null,
    requires_sponsorship: null,
    over_18: null,
    willing_to_relocate: null,
  });
  const [logistics, setLogistics] = useState<LogisticsPreferences>({
    desired_salary: null,
    earliest_start_date: null,
    notice_period: null,
    referral_source: null,
  });
  const [demographics, setDemographics] = useState<Demographics>(emptyDemographics());
  const [raceEthnicityText, setRaceEthnicityText] = useState('');
  const [applyPassword, setApplyPassword] = useState('');
  const [seeded, setSeeded] = useState(false);
  const [demographicsSeeded, setDemographicsSeeded] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState<ConfirmationAction | null>(null);

  useEffect(() => {
    if (preferences && !seeded) {
      setWorkEligibility(preferences.work_eligibility);
      setLogistics(preferences.logistics);
      setSeeded(true);
    }
  }, [preferences, seeded]);

  useEffect(() => {
    if (!consented) {
      setDemographics(emptyDemographics());
      setRaceEthnicityText('');
      setDemographicsSeeded(false);
      return;
    }
    if (demographicsData && !demographicsSeeded) {
      setDemographics({
        gender: demographicsData.gender ?? 'decline_to_answer',
        race_ethnicity: demographicsData.race_ethnicity ?? [],
        veteran_status: demographicsData.veteran_status ?? 'decline_to_answer',
        disability_status: demographicsData.disability_status ?? 'decline_to_answer',
      });
      setRaceEthnicityText((demographicsData.race_ethnicity ?? []).join(', '));
      setDemographicsSeeded(true);
    }
  }, [demographicsData, consented, demographicsSeeded]);

  const runMutation = async (
    action: () => Promise<unknown>,
    successMsg: string,
    errorFallback: string
  ) => {
    try {
      await action();
      showSuccess(successMsg);
      return true;
    } catch (err) {
      showError(extractApiErrorMessage(err, errorFallback));
      return false;
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !preferences) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => refetchPreferences()}>
            Retry
          </Button>
        }
      >
        Application settings could not be loaded. Your existing answers have not been changed.
      </Alert>
    );
  }

  const handleConfirmAction = async () => {
    switch (confirmationAction) {
      case 'grant-consent':
        await runMutation(
          () => updateConsentMutation.mutateAsync(true),
          'Demographic consent granted',
          'Failed to update consent'
        );
        break;
      case 'withdraw-consent':
        await runMutation(
          () => updateConsentMutation.mutateAsync(false),
          'Demographic consent withdrawn',
          'Failed to update consent'
        );
        break;
      case 'delete-demographics':
        if (
          await runMutation(
            () => deleteDemographicsMutation.mutateAsync(),
            'Demographics deleted',
            'Failed to delete demographics'
          )
        ) {
          setDemographics(emptyDemographics());
          setRaceEthnicityText('');
        }
        break;
      case 'delete-credentials':
        if (
          await runMutation(
            () => deleteApplyCredentialsMutation.mutateAsync(),
            'Careers-site password removed',
            'Failed to remove apply credentials'
          )
        ) {
          setApplyPassword('');
        }
        break;
    }
    setConfirmationAction(null);
  };

  const confirmationCopy = confirmationAction ? CONFIRMATION_META[confirmationAction] : null;
  const applyCredentialsConfigured = applyCredentialsStatus?.configured ?? false;

  return (
    <>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        These answers are used when automation agents fill job applications. Only provide truthful
        information — agents will never invent legal, eligibility, or EEO answers.
      </Typography>

      <EditSectionHeader
        first
        title="Work eligibility"
        description="Common yes/no questions on application forms."
      />
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {ELIGIBILITY_FIELDS.map(({ key, label }) => (
          <Grid size={{ xs: 12, md: 6 }} key={key}>
            <FormControl fullWidth>
              <InputLabel id={`${key}-label`}>{label}</InputLabel>
              <Select
                labelId={`${key}-label`}
                label={label}
                value={boolToTriState(workEligibility[key])}
                onChange={(e) =>
                  setWorkEligibility((prev) => ({
                    ...prev,
                    [key]: triStateToBool(e.target.value as TriState),
                  }))
                }
              >
                <MenuItem value="">Not specified</MenuItem>
                <MenuItem value="true">Yes</MenuItem>
                <MenuItem value="false">No</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        ))}
      </Grid>

      <EditSectionHeader
        title="Logistics"
        description="Salary expectations, start date, and similar non-sensitive details."
      />
      <Stack spacing={2} sx={{ mb: 2 }}>
        {LOGISTICS_FIELDS.map(({ key, label, placeholder }) => (
          <TextField
            key={key}
            label={label}
            placeholder={placeholder}
            value={logistics[key] ?? ''}
            onChange={(e) => setLogistics((prev) => ({ ...prev, [key]: e.target.value || null }))}
            fullWidth
          />
        ))}
      </Stack>

      <Button
        variant="contained"
        startIcon={
          updatePreferencesMutation.isPending ? (
            <CircularProgress size={18} color="inherit" />
          ) : (
            <SaveIcon />
          )
        }
        onClick={() =>
          void runMutation(
            () =>
              updatePreferencesMutation.mutateAsync({
                work_eligibility: workEligibility,
                logistics,
              }),
            'Application preferences saved',
            'Failed to save application preferences'
          )
        }
        disabled={updatePreferencesMutation.isPending}
        sx={{ mb: 4 }}
      >
        Save eligibility & logistics
      </Button>

      <EditSectionHeader
        title="Careers-site password"
        description="Password used when automation creates or signs in to employer accounts (e.g. Workday). Stored encrypted. Agent tokens need the apply-credentials scope to use it."
      />
      <Alert severity="info" sx={{ mb: 2 }}>
        {applyCredentialsConfigured
          ? 'A password is saved. Enter a new one below to replace it.'
          : 'No careers-site password saved yet.'}
      </Alert>
      <TextField
        label="Careers-site password"
        type="password"
        value={applyPassword}
        onChange={(e) => setApplyPassword(e.target.value)}
        fullWidth
        autoComplete="new-password"
        helperText="Minimum 8 characters. Used for automated account creation and sign-in."
      />
      <Stack direction="row" spacing={2} sx={{ mt: 2, mb: 4 }}>
        <Button
          variant="contained"
          startIcon={
            updateApplyCredentialsMutation.isPending ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              <SaveIcon />
            )
          }
          onClick={() => {
            if (applyPassword.length < 8) {
              showError('Password must be at least 8 characters');
              return;
            }
            void runMutation(
              () => updateApplyCredentialsMutation.mutateAsync(applyPassword),
              'Careers-site password saved',
              'Failed to save apply credentials'
            ).then((ok) => ok && setApplyPassword(''));
          }}
          disabled={updateApplyCredentialsMutation.isPending || applyPassword.length === 0}
        >
          Save password
        </Button>
        {applyCredentialsConfigured && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setConfirmationAction('delete-credentials')}
            disabled={deleteApplyCredentialsMutation.isPending}
          >
            Remove password
          </Button>
        )}
      </Stack>

      <EditSectionHeader
        title="EEO / demographics"
        description="Optional self-identification data, stored encrypted on the server. Agents only receive this if you consent and grant the demographics scope on an agent token."
      />
      <Alert severity="warning" sx={{ mb: 2 }}>
        Demographic data is sensitive. Enable consent only if you want automation agents to autofill
        EEO questions on your behalf.
      </Alert>
      <FormControlLabel
        control={
          <Switch
            checked={consented}
            onChange={(e) =>
              setConfirmationAction(e.target.checked ? 'grant-consent' : 'withdraw-consent')
            }
            disabled={updateConsentMutation.isPending}
          />
        }
        label="I consent to storing encrypted demographic data for job application autofill"
      />

      {consented && (
        <Box sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel id="gender-label">Gender</InputLabel>
                <Select
                  labelId="gender-label"
                  value={demographics.gender}
                  label="Gender"
                  onChange={(e) =>
                    setDemographics((prev) => ({
                      ...prev,
                      gender: e.target.value as GenderIdentity,
                    }))
                  }
                >
                  <MenuItem value="decline_to_answer">Decline to answer</MenuItem>
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="nonbinary">Non-binary</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel id="veteran-label">Veteran status</InputLabel>
                <Select
                  labelId="veteran-label"
                  value={demographics.veteran_status}
                  label="Veteran status"
                  onChange={(e) =>
                    setDemographics((prev) => ({
                      ...prev,
                      veteran_status: e.target.value as VeteranStatus,
                    }))
                  }
                >
                  <MenuItem value="decline_to_answer">Decline to answer</MenuItem>
                  <MenuItem value="not_a_veteran">Not a veteran</MenuItem>
                  <MenuItem value="veteran">Veteran</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={12}>
              <FormControl fullWidth>
                <InputLabel id="disability-label">Disability status</InputLabel>
                <Select
                  labelId="disability-label"
                  value={demographics.disability_status}
                  label="Disability status"
                  onChange={(e) =>
                    setDemographics((prev) => ({
                      ...prev,
                      disability_status: e.target.value as DisabilityStatus,
                    }))
                  }
                >
                  <MenuItem value="decline_to_answer">Decline to answer</MenuItem>
                  <MenuItem value="no">No</MenuItem>
                  <MenuItem value="yes">Yes</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={12}>
              <TextField
                label="Race / ethnicity"
                value={raceEthnicityText}
                onChange={(e) => setRaceEthnicityText(e.target.value)}
                fullWidth
                helperText="Comma-separated values if a form allows multiple selections"
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              startIcon={
                updateDemographicsMutation.isPending ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <SaveIcon />
                )
              }
              onClick={() =>
                void runMutation(
                  () =>
                    updateDemographicsMutation.mutateAsync({
                      ...demographics,
                      race_ethnicity: raceEthnicityText
                        .split(',')
                        .map((item) => item.trim())
                        .filter(Boolean),
                    }),
                  'Demographics saved',
                  'Failed to save demographics'
                )
              }
              disabled={updateDemographicsMutation.isPending}
            >
              Save demographics
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={() => setConfirmationAction('delete-demographics')}
              disabled={deleteDemographicsMutation.isPending}
            >
              Delete demographics
            </Button>
          </Stack>
        </Box>
      )}

      <Dialog open={confirmationCopy !== null} onClose={() => setConfirmationAction(null)}>
        <DialogTitle>{confirmationCopy?.title}</DialogTitle>
        <DialogContent>
          <Typography>{confirmationCopy?.message}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmationAction(null)}>Cancel</Button>
          <Button
            color={
              confirmationAction === 'grant-consent' || confirmationAction === null
                ? 'primary'
                : 'error'
            }
            variant="contained"
            onClick={() => void handleConfirmAction()}
          >
            {confirmationCopy?.action}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
