import {
  Work as ApplicationsIcon,
  Image as MediaIcon,
  AccountCircle as PersonalIcon,
  Settings as PreferencesIcon,
  AutoStories as StoryIcon,
} from '@mui/icons-material';
import type { ComponentType } from 'react';
import type { ProfileEditTabProps } from '../../../types/profileEdit';
import type { IconTabBarItem } from '../../common/IconTabBar';
import { ApplicationPreferencesEditTab } from './ApplicationPreferencesEditTab';
import { LifeStoryEditTab } from './LifeStoryEditTab';
import { PersonalInfoEditTab } from './PersonalInfoEditTab';
import { PreferencesEditTab } from './PreferencesEditTab';
import { ProfileMediaEditTab } from './ProfileMediaEditTab';

export interface ProfileEditTabConfig extends IconTabBarItem {
  Tab: ComponentType<ProfileEditTabProps>;
}

export const PROFILE_EDIT_TABS: readonly ProfileEditTabConfig[] = [
  {
    label: 'Personal information',
    icon: PersonalIcon,
    Tab: PersonalInfoEditTab,
  },
  {
    label: 'AI & document defaults',
    icon: PreferencesIcon,
    Tab: PreferencesEditTab,
  },
  {
    label: 'Story & voice',
    icon: StoryIcon,
    Tab: LifeStoryEditTab,
  },
  {
    label: 'Picture & signature',
    icon: MediaIcon,
    Tab: ProfileMediaEditTab,
  },
  {
    label: 'Application automation',
    icon: ApplicationsIcon,
    Tab: ApplicationPreferencesEditTab,
  },
];
