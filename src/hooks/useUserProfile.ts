import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { profileKeys } from '../lib/queryKeys';
import { queryClient } from '../providers/QueryProvider';
import {
  deleteProfilePicture,
  deleteSignature,
  getUserProfile,
  updateLifeStory,
  updatePersonalInformation,
  updatePromptPreferences,
  updateSystemPreferences,
  uploadProfilePicture,
  uploadSignature,
} from '../services/profileService';
import { type AppearanceMode, buildAppearanceFeaturesPatch } from '../theme/appearance';
import type { Profile } from '../types/models';

const PROFILE_STALE_TIME = 5 * 60 * 1000;

const invalidateProfile = () => {
  queryClient.invalidateQueries({ queryKey: profileKeys.all });
};

export const useUserProfile = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: profileKeys.me(user?.id),
    queryFn: getUserProfile,
    enabled: !!user?.id,
    staleTime: PROFILE_STALE_TIME,
  });
};

export const useProfileMutations = () => {
  const updatePersonalInfo = useMutation({
    mutationFn: updatePersonalInformation,
    onSuccess: invalidateProfile,
  });

  const updateLifeStoryMutation = useMutation({
    mutationFn: updateLifeStory,
    onSuccess: invalidateProfile,
  });

  const updatePromptPrefs = useMutation({
    mutationFn: (prefs: Partial<NonNullable<Profile['prompt_preferences']>>) =>
      updatePromptPreferences(prefs),
    onSuccess: invalidateProfile,
  });

  const updateSystemPrefs = useMutation({
    mutationFn: (prefs: Partial<NonNullable<Profile['system_preferences']>>) =>
      updateSystemPreferences(prefs),
    onSuccess: invalidateProfile,
  });

  const uploadPicture = useMutation({
    mutationFn: uploadProfilePicture,
    onSuccess: invalidateProfile,
  });

  const deletePicture = useMutation({
    mutationFn: deleteProfilePicture,
    onSuccess: invalidateProfile,
  });

  const uploadSignatureMutation = useMutation({
    mutationFn: uploadSignature,
    onSuccess: invalidateProfile,
  });

  const deleteSignatureMutation = useMutation({
    mutationFn: deleteSignature,
    onSuccess: invalidateProfile,
  });

  return {
    updatePersonalInfo,
    updateLifeStoryMutation,
    updatePromptPrefs,
    updateSystemPrefs,
    uploadPicture,
    deletePicture,
    uploadSignatureMutation,
    deleteSignatureMutation,
  };
};

export const useUpdateAppearanceMode = () => {
  const { showError } = useToast();

  return useMutation({
    mutationFn: async ({
      profile,
      theme_mode,
    }: {
      profile: Profile;
      theme_mode: AppearanceMode;
    }) => {
      const features = buildAppearanceFeaturesPatch(
        profile.system_preferences?.features,
        theme_mode
      );
      return updateSystemPreferences({
        features,
        ...(profile.system_preferences?.llm && { llm: profile.system_preferences.llm }),
        ...(profile.system_preferences?.templates && {
          templates: profile.system_preferences.templates,
        }),
        ...(profile.system_preferences?.privacy && {
          privacy: profile.system_preferences.privacy,
        }),
        ...(profile.system_preferences?.notifications && {
          notifications: profile.system_preferences.notifications,
        }),
      });
    },
    onMutate: async ({ profile, theme_mode }) => {
      const profileQueryKey = profileKeys.me(profile.user_id);
      await queryClient.cancelQueries({ queryKey: profileQueryKey });
      const previous = queryClient.getQueryData<Profile>(profileQueryKey);
      if (previous) {
        queryClient.setQueryData<Profile>(profileQueryKey, {
          ...previous,
          system_preferences: {
            ...previous.system_preferences,
            features: buildAppearanceFeaturesPatch(
              previous.system_preferences?.features,
              theme_mode
            ),
          },
        });
      }
      return { previous, profileQueryKey };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous && context.profileQueryKey) {
        queryClient.setQueryData(context.profileQueryKey, context.previous);
      }
      showError('Failed to update appearance. Please try again.');
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: profileKeys.me(variables.profile.user_id) });
    },
  });
};
