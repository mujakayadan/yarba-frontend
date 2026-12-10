import { useMutation } from '@tanstack/react-query';
import { useToast } from '../contexts/ToastContext';
import { profileKeys } from '../lib/queryKeys';
import { queryClient } from '../providers/QueryProvider';
import { updateSystemPreferences } from '../services/profileService';
import { type AppearanceMode, buildAppearanceFeaturesPatch } from '../theme/appearance';
import type { Profile } from '../types/models';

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
