import {
  Check as CheckIcon,
  Palette as PaletteIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import {
  Box,
  CircularProgress,
  Divider,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Typography,
} from '@mui/material';
import type React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useAppearance } from '../../contexts/AppearanceContext';
import { useUpdateAppearanceMode } from '../../hooks/useUpdateAppearanceMode';
import { useUserProfile } from '../../hooks/useUserProfile';
import { APPEARANCE_MODE_LABELS, type AppearanceMode } from '../../theme/appearance';

const APPEARANCE_MODES: AppearanceMode[] = ['default', 'light', 'dark'];

interface ProfileMenuAppearanceProps {
  onClose: () => void;
}

export const ProfileMenuAppearance: React.FC<ProfileMenuAppearanceProps> = ({ onClose }) => {
  const { appearance } = useAppearance();
  const { data: profile } = useUserProfile();
  const updateAppearance = useUpdateAppearanceMode();

  const handleSelect = (mode: AppearanceMode) => {
    if (!profile || mode === appearance || updateAppearance.isPending) {
      return;
    }
    updateAppearance.mutate({ profile, theme_mode: mode });
    onClose();
  };

  return (
    <>
      <Divider />
      <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
        <Typography variant="overline" sx={{ lineHeight: 1.5, color: 'text.secondary' }}>
          Appearance
        </Typography>
      </Box>
      {APPEARANCE_MODES.map((mode) => (
        <MenuItem
          key={mode}
          selected={appearance === mode}
          disabled={!profile || updateAppearance.isPending}
          onClick={() => handleSelect(mode)}
        >
          <ListItemIcon sx={{ minWidth: 32 }}>
            {updateAppearance.isPending && appearance === mode ? (
              <CircularProgress size={18} color="inherit" />
            ) : appearance === mode ? (
              <CheckIcon fontSize="small" />
            ) : (
              <PaletteIcon fontSize="small" sx={{ opacity: 0.5 }} />
            )}
          </ListItemIcon>
          <ListItemText primary={APPEARANCE_MODE_LABELS[mode]} />
        </MenuItem>
      ))}
      <MenuItem component={RouterLink} to="/settings/ai-preferences" onClick={onClose}>
        <ListItemIcon sx={{ minWidth: 32 }}>
          <SettingsIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText primary="AI & document defaults" secondary="Open Settings" />
      </MenuItem>
    </>
  );
};
