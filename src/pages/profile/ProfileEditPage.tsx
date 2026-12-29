import { Close as CloseIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  type SelectChangeEvent,
  Typography,
} from '@mui/material';
import type React from 'react';
import { Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { TabPanelFallback } from '../../components/common/TabPanel';
import { PROFILE_EDIT_TABS } from '../../components/profile/edit/profileEditTabs';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useProfileMutations, useUserProfile } from '../../hooks/useUserProfile';
import { pickProfileImage } from '../../platform/nativeFilePicker';
import { isNativeRuntime } from '../../platform/nativeRuntime';
import { buildAppearanceFeaturesPatch } from '../../theme/appearance';
import type { Profile } from '../../types/models';
import type {
  ProfileEditTabProps,
  ProfilePersonalInfoForm,
  ProfilePreferencesForm,
} from '../../types/profileEdit';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { createDebugger } from '../../utils/debug';
import {
  emptyPersonalInfo,
  seedPersonalInfoFromProfile,
  seedPreferencesFromProfile,
} from '../../utils/profileFormSeed';
import { validateImageFile } from '../../utils/uploadFiles';

const debug = createDebugger('ProfileEditPage');

const MEDIA_TAB_INDEX = PROFILE_EDIT_TABS.length - 2;
const APPLICATION_TAB_INDEX = PROFILE_EDIT_TABS.length - 1;

interface ProfileEditPageProps {
  embedded?: boolean;
  sectionIndex?: number;
  onDirtyChange?: (dirty: boolean) => void;
}

const parseNumberOrDefault = (value: string, defaultValue = 0): number => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
};

const ProfileEditPage: React.FC<ProfileEditPageProps> = ({ sectionIndex = 0, onDirtyChange }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const { data: profile, isLoading: profileLoading, isError } = useUserProfile();
  const {
    updatePersonalInfo,
    updateLifeStoryMutation,
    updatePromptPrefs,
    updateSystemPrefs,
    uploadPicture,
    deletePicture,
    uploadSignatureMutation,
    deleteSignatureMutation,
  } = useProfileMutations();

  const [loading, setLoading] = useState(false);
  const [formSeeded, setFormSeeded] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [uploadType, setUploadType] = useState<'profile' | 'signature' | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pickingImage, setPickingImage] = useState(false);
  const [imageVersion, setImageVersion] = useState<number>(Date.now());
  const [isDirty, setIsDirty] = useState(false);
  const [pendingMediaDelete, setPendingMediaDelete] = useState<'profile' | 'signature' | null>(
    null
  );
  const [personalInfoErrors, setPersonalInfoErrors] = useState<
    Partial<Record<keyof ProfilePersonalInfoForm, string>>
  >({});

  const [personalInfo, setPersonalInfo] = useState(emptyPersonalInfo());
  const [lifeStory, setLifeStory] = useState('');
  const [preferences, setPreferences] = useState<ProfilePreferencesForm>(
    seedPreferencesFromProfile({} as Profile)
  );

  useEffect(() => {
    if (profile && !formSeeded) {
      setPersonalInfo(seedPersonalInfoFromProfile(profile));
      setLifeStory(profile.life_story || '');
      setPreferences(seedPreferencesFromProfile(profile));
      setFormSeeded(true);
    }
  }, [profile, formSeeded]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => {
      onDirtyChange?.(false);
    };
  }, [isDirty, onDirtyChange]);

  const applySelectedImage = (file: File | null) => {
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setMediaError(validationError);
      setSelectedFile(null);
      return;
    }
    setMediaError(null);
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !uploadType) return;
    setMediaError(null);
    try {
      if (uploadType === 'profile') {
        await uploadPicture.mutateAsync(selectedFile);
        showSuccess('Profile picture updated successfully!');
      } else {
        await uploadSignatureMutation.mutateAsync(selectedFile);
        showSuccess('Signature updated successfully!');
      }
      setImageVersion(Date.now());
      setOpenDialog(false);
      setSelectedFile(null);
    } catch (err) {
      debug.error(`Failed to upload ${uploadType}:`, err);
      setMediaError(
        `Failed to upload ${uploadType === 'profile' ? 'profile picture' : 'signature'}. Please try again.`
      );
    }
  };

  const handleDeleteMedia = async (kind: 'profile' | 'signature') => {
    setMediaError(null);
    try {
      if (kind === 'profile') {
        await deletePicture.mutateAsync();
        showSuccess('Profile picture removed successfully!');
      } else {
        await deleteSignatureMutation.mutateAsync();
        showSuccess('Signature removed successfully!');
      }
      setImageVersion(Date.now());
    } catch (err) {
      debug.error(`Failed to delete ${kind}:`, err);
      setMediaError(
        `Failed to delete ${kind === 'profile' ? 'profile picture' : 'signature'}. Please try again.`
      );
    }
  };

  const ActiveTab = PROFILE_EDIT_TABS[sectionIndex]?.Tab;
  const uploading = uploadPicture.isPending || uploadSignatureMutation.isPending;
  const isMediaTab = sectionIndex === MEDIA_TAB_INDEX;
  const isSelfSavingTab = isMediaTab || sectionIndex === APPLICATION_TAB_INDEX;

  const handleSave = async () => {
    if (isSelfSavingTab) return;
    setLoading(true);
    try {
      if (sectionIndex === 0) {
        const nextErrors: Partial<Record<keyof ProfilePersonalInfoForm, string>> = {};
        if (!personalInfo.full_name.trim()) {
          nextErrors.full_name = 'Enter the name you want shown on applications.';
        }
        if (!personalInfo.email.trim()) {
          nextErrors.email = 'Enter your primary contact email.';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalInfo.email)) {
          nextErrors.email = 'Enter a valid email address.';
        }
        if (Object.keys(nextErrors).length > 0) {
          setPersonalInfoErrors(nextErrors);
          return;
        }
        await updatePersonalInfo.mutateAsync({
          full_name: personalInfo.full_name,
          email: personalInfo.email,
          phone: personalInfo.phone,
          address: personalInfo.address,
          linkedin: personalInfo.linkedin,
          github: personalInfo.github,
          website: personalInfo.website,
          calendly_url: personalInfo.calendly_url || undefined,
        });
        showSuccess('Personal information updated successfully!');
      } else if (sectionIndex === 1) {
        await updatePromptPrefs.mutateAsync({
          selection_mode: preferences.selection_mode,
          career_summary: {
            min_words: parseNumberOrDefault(preferences.career_summary_min_words),
            max_words: parseNumberOrDefault(preferences.career_summary_max_words),
          },
          work_experience: {
            max_jobs: parseNumberOrDefault(preferences.work_experience_max_jobs),
            bullet_points_per_job: parseNumberOrDefault(
              preferences.work_experience_bullet_points_per_job
            ),
          },
          project: {
            max_projects: parseNumberOrDefault(preferences.project_max_projects),
            bullet_points_per_project: parseNumberOrDefault(
              preferences.project_bullet_points_per_project
            ),
          },
          skills: {
            max_categories: parseNumberOrDefault(preferences.skills_max_categories),
            min_per_category: parseNumberOrDefault(preferences.skills_min_per_category),
            max_per_category: parseNumberOrDefault(preferences.skills_max_per_category),
          },
          education: {
            max_entries: parseNumberOrDefault(preferences.education_max_entries),
            max_courses: parseNumberOrDefault(preferences.education_max_courses),
          },
          cover_letter: {
            paragraphs: parseNumberOrDefault(preferences.cover_letter_paragraphs),
            target_age: parseNumberOrDefault(preferences.cover_letter_target_age),
          },
          awards: { max_awards: parseNumberOrDefault(preferences.awards_max_awards) },
          publications: {
            max_publications: parseNumberOrDefault(preferences.publications_max_publications),
          },
        });
        await updateSystemPrefs.mutateAsync({
          features: buildAppearanceFeaturesPatch(
            {
              check_clearance: preferences.feature_check_clearance,
              auto_save: preferences.feature_auto_save,
              dark_mode: preferences.theme_mode === 'dark',
            },
            preferences.theme_mode
          ),
          templates: {
            default_resume_template_id: preferences.default_resume_template_id,
            default_cover_letter_template_id: preferences.default_cover_letter_template_id,
          },
          ...(profile?.system_preferences?.llm && { llm: profile.system_preferences.llm }),
          ...(profile?.system_preferences?.privacy && {
            privacy: profile.system_preferences.privacy,
          }),
          ...(profile?.system_preferences?.notifications && {
            notifications: profile.system_preferences.notifications,
          }),
        });
        showSuccess('Preferences updated successfully!');
      } else if (sectionIndex === 2) {
        await updateLifeStoryMutation.mutateAsync(lifeStory);
        showSuccess('Life story updated successfully!');
      }
      setIsDirty(false);
    } catch (err: unknown) {
      debug.error('Failed to update profile:', err);
      showError(extractApiErrorMessage(err, 'Failed to update profile. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  if (profileLoading) {
    return <PageLoadingState />;
  }

  if (isError || !profile) {
    return (
      <PageErrorState
        title="Edit Profile"
        message="Unable to load profile information. Please try again later."
        backLabel="Back to Settings"
        onBack={() => navigate('/settings/personal')}
      />
    );
  }

  const tabProps: ProfileEditTabProps = {
    personalInfo,
    personalInfoErrors,
    onPersonalInfoChange: (e) => {
      const { name, value } = e.target;
      setPersonalInfo((prev) => ({ ...prev, [name]: value }));
      setPersonalInfoErrors((prev) => ({ ...prev, [name]: undefined }));
      setIsDirty(true);
    },
    lifeStory,
    onLifeStoryChange: (e) => {
      setLifeStory(e.target.value);
      setIsDirty(true);
    },
    preferences,
    onPreferenceChange: (e: SelectChangeEvent) => {
      setPreferences((prev) => ({ ...prev, [e.target.name]: e.target.value }));
      setIsDirty(true);
    },
    onNumberInputChange: (e) => {
      setPreferences((prev) => ({ ...prev, [e.target.name]: e.target.value }));
      setIsDirty(true);
    },
    onSwitchChange: (e) => {
      setPreferences((prev) => ({ ...prev, [e.target.name]: e.target.checked }));
      setIsDirty(true);
    },
    profile,
    userEmail: user?.email,
    imageVersion,
    onOpenUploadDialog: (type) => {
      setUploadType(type);
      setOpenDialog(true);
    },
    onDeleteProfilePicture: () => setPendingMediaDelete('profile'),
    onDeleteSignature: () => setPendingMediaDelete('signature'),
  };

  return (
    <Box sx={{ width: '100%' }}>
      {!isSelfSavingTab && (
        <Box
          sx={{
            display: 'flex',
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
            flexDirection: { xs: 'column', sm: 'row' },
            p: 1.5,
            mb: 2,
            borderRadius: 2,
            bgcolor: 'action.hover',
          }}
        >
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Changes in this section are saved together.
          </Typography>
          <Button
            variant="contained"
            onClick={() => void handleSave()}
            disabled={loading || !isDirty}
            sx={{ minWidth: 152, width: { xs: '100%', sm: 'auto' } }}
          >
            {loading ? 'Saving…' : isDirty ? 'Save changes' : 'Saved'}
          </Button>
        </Box>
      )}

      {isMediaTab && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Profile picture and signature uploads save immediately. Use the upload and delete controls
          in this tab.
        </Alert>
      )}

      {sectionIndex === APPLICATION_TAB_INDEX && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Application settings save using the buttons within this tab.
        </Alert>
      )}

      {mediaError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {mediaError}
        </Alert>
      )}

      <Paper elevation={0} variant="outlined" sx={{ mb: 2, borderRadius: 2, overflow: 'hidden' }}>
        <Box
          sx={{
            p: { xs: 2, sm: 3 },
            '& .MuiFormHelperText-root': { fontSize: '0.75rem', lineHeight: 1.4 },
          }}
        >
          {ActiveTab && (
            <Suspense fallback={<TabPanelFallback />}>
              <ActiveTab {...tabProps} />
            </Suspense>
          )}
        </Box>
      </Paper>

      <Dialog
        open={openDialog}
        onClose={() => {
          if (uploading) return;
          setOpenDialog(false);
          setSelectedFile(null);
          setMediaError(null);
        }}
      >
        <DialogTitle>
          {uploadType === 'profile' ? 'Upload Profile Picture' : 'Upload Signature'}
          <IconButton
            aria-label="close"
            disabled={uploading}
            onClick={() => {
              setOpenDialog(false);
              setSelectedFile(null);
              setMediaError(null);
            }}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {mediaError && (
            <Alert severity="error" sx={{ mt: 1, mb: 1.5 }} onClose={() => setMediaError(null)}>
              {mediaError}
            </Alert>
          )}
          <Box sx={{ mt: 2 }}>
            {isNativeRuntime() ? (
              <Button
                variant="outlined"
                onClick={async () => {
                  setPickingImage(true);
                  setMediaError(null);
                  try {
                    applySelectedImage(await pickProfileImage());
                  } catch (error: unknown) {
                    setMediaError(
                      extractApiErrorMessage(error, 'Could not open that photo. Please try again.')
                    );
                    setSelectedFile(null);
                  } finally {
                    setPickingImage(false);
                  }
                }}
                disabled={pickingImage || uploading}
                sx={{ minHeight: 44 }}
              >
                {pickingImage ? 'Opening photos…' : 'Choose File'}
              </Button>
            ) : (
              <>
                <input
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  style={{ display: 'none' }}
                  id="profile-file-upload"
                  type="file"
                  onChange={(event) => {
                    applySelectedImage(event.target.files?.[0] ?? null);
                    event.target.value = '';
                  }}
                />
                <label htmlFor="profile-file-upload">
                  <Button variant="outlined" component="span" sx={{ minHeight: 44 }}>
                    Choose File
                  </Button>
                </label>
              </>
            )}
            {selectedFile && (
              <Typography variant="body2" sx={{ ml: 2, display: 'inline' }}>
                {selectedFile.name}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={uploading}
            onClick={() => {
              setOpenDialog(false);
              setSelectedFile(null);
              setMediaError(null);
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void handleUpload()}
            disabled={!selectedFile || uploading}
            variant="contained"
            startIcon={uploading ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={pendingMediaDelete !== null}
        onClose={() => {
          if (deletePicture.isPending || deleteSignatureMutation.isPending) return;
          setPendingMediaDelete(null);
        }}
      >
        <DialogTitle>
          Remove {pendingMediaDelete === 'profile' ? 'profile picture' : 'signature'}?
        </DialogTitle>
        <DialogContent>
          <Typography>
            This removes the image from Yarba and from future generated documents. You can upload a
            replacement later.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={deletePicture.isPending || deleteSignatureMutation.isPending}
            onClick={() => setPendingMediaDelete(null)}
          >
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            disabled={deletePicture.isPending || deleteSignatureMutation.isPending}
            startIcon={
              deletePicture.isPending || deleteSignatureMutation.isPending ? (
                <CircularProgress size={18} color="inherit" />
              ) : undefined
            }
            onClick={async () => {
              if (pendingMediaDelete) {
                await handleDeleteMedia(pendingMediaDelete);
              }
              setPendingMediaDelete(null);
            }}
          >
            {deletePicture.isPending || deleteSignatureMutation.isPending
              ? 'Removing...'
              : 'Remove'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProfileEditPage;
