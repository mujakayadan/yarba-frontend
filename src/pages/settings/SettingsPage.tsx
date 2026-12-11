import {
  AccountCircle as AccountIcon,
  AutoAwesome as AiIcon,
  Work as ApplicationsIcon,
  Image as MediaIcon,
  Badge as PersonalIcon,
  PrivacyTip as PrivacyIcon,
  Description as StoryIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  type SelectChangeEvent,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useCompactDialogProps } from '../../components/common/useCompactDialog';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import DataPrivacySettings from '../../components/settings/DataPrivacySettings';
import { MONO_FONT_FAMILY } from '../../theme/fonts';
import ProfileEditPage from '../profile/ProfileEditPage';
import UserPage from '../user/UserPage';

type SettingsGroup = 'profile' | 'workspace';

type SettingsSection =
  | {
      slug: 'personal' | 'ai-preferences' | 'story' | 'media' | 'applications';
      label: string;
      description: string;
      icon: React.ReactNode;
      group: SettingsGroup;
      kind: 'profile';
      profileIndex: number;
    }
  | {
      slug: 'account-security';
      label: string;
      description: string;
      icon: React.ReactNode;
      group: SettingsGroup;
      kind: 'account';
    }
  | {
      slug: 'data-privacy';
      label: string;
      description: string;
      icon: React.ReactNode;
      group: SettingsGroup;
      kind: 'privacy';
    };

const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  {
    slug: 'personal',
    label: 'Personal information',
    description: 'Contact details and professional links used in your documents.',
    icon: <PersonalIcon fontSize="small" />,
    group: 'profile',
    kind: 'profile',
    profileIndex: 0,
  },
  {
    slug: 'ai-preferences',
    label: 'AI & document defaults',
    description: 'Control generation limits, default templates, appearance, and AI behavior.',
    icon: <AiIcon fontSize="small" />,
    group: 'profile',
    kind: 'profile',
    profileIndex: 1,
  },
  {
    slug: 'story',
    label: 'Story & voice',
    description: 'Give Yarba personal context for more authentic writing.',
    icon: <StoryIcon fontSize="small" />,
    group: 'profile',
    kind: 'profile',
    profileIndex: 2,
  },
  {
    slug: 'media',
    label: 'Picture & signature',
    description: 'Manage images used in your profile and generated documents.',
    icon: <MediaIcon fontSize="small" />,
    group: 'profile',
    kind: 'profile',
    profileIndex: 3,
  },
  {
    slug: 'applications',
    label: 'Application automation',
    description: 'Set reusable answers, eligibility, consent, and secure credentials.',
    icon: <ApplicationsIcon fontSize="small" />,
    group: 'workspace',
    kind: 'profile',
    profileIndex: 4,
  },
  {
    slug: 'data-privacy',
    label: 'Data & privacy',
    description: 'Control optional analytics, exports, and account deletion.',
    icon: <PrivacyIcon fontSize="small" />,
    group: 'workspace',
    kind: 'privacy',
  },
  {
    slug: 'account-security',
    label: 'Account & security',
    description: 'Manage your password, account details, and agent access.',
    icon: <AccountIcon fontSize="small" />,
    group: 'workspace',
    kind: 'account',
  },
];

const SETTINGS_GROUPS: Array<{ id: SettingsGroup; title: string }> = [
  { id: 'profile', title: 'Profile & AI' },
  { id: 'workspace', title: 'Workspace & Account' },
];

const getSection = (slug: string | undefined) =>
  SETTINGS_SECTIONS.find((section) => section.slug === slug);

const SettingsPage: React.FC = () => {
  const { section: sectionSlug } = useParams<{ section: string }>();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const compactDialog = useCompactDialogProps();
  const section = getSection(sectionSlug);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [pendingSection, setPendingSection] = useState<string | null>(null);

  if (!section) {
    return <Navigate to="/settings/personal" replace />;
  }

  const navigateToSection = (slug: string) => {
    if (settingsDirty && slug !== section.slug) {
      setPendingSection(slug);
      return;
    }
    navigate(`/settings/${slug}`);
  };

  const handleMobileSectionChange = (event: SelectChangeEvent) => {
    navigateToSection(event.target.value);
  };

  const renderSection = () => {
    switch (section.kind) {
      case 'profile':
        return (
          <ProfileEditPage
            key={section.slug}
            embedded
            sectionIndex={section.profileIndex}
            onDirtyChange={setSettingsDirty}
          />
        );
      case 'account':
        return <UserPage embedded />;
      case 'privacy':
        return <DataPrivacySettings />;
      default: {
        const exhaustiveCheck: never = section;
        return exhaustiveCheck;
      }
    }
  };

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      <ViewPageHeader
        title="Settings"
        description="Manage your profile details, AI generation limits, document templates, application automation, and account security."
      />

      {isMobile ? (
        <FormControl fullWidth sx={{ mb: 2.5 }}>
          <InputLabel id="settings-section-label">Settings section</InputLabel>
          <Select
            labelId="settings-section-label"
            value={section.slug}
            label="Settings section"
            onChange={handleMobileSectionChange}
          >
            {SETTINGS_SECTIONS.map((item) => (
              <MenuItem key={item.slug} value={item.slug}>
                {item.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      ) : null}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: { xs: 0, md: 3.5 },
        }}
      >
        {!isMobile && (
          <Box
            component="nav"
            aria-label="Settings sections"
            sx={{
              width: 236,
              flexShrink: 0,
              position: 'sticky',
              top: 84,
            }}
          >
            {SETTINGS_GROUPS.map((group, groupIdx) => (
              <Box key={group.id} sx={{ mt: groupIdx === 0 ? 0 : 2.5 }}>
                <Typography
                  sx={{
                    fontFamily: MONO_FONT_FAMILY,
                    fontSize: '0.6875rem',
                    letterSpacing: '0.09em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    px: 1.5,
                    pb: 0.75,
                    display: 'block',
                  }}
                >
                  {group.title}
                </Typography>
                <List disablePadding>
                  {SETTINGS_SECTIONS.filter((item) => item.group === group.id).map((item) => {
                    const active = item.slug === section.slug;
                    return (
                      <ListItemButton
                        key={item.slug}
                        selected={active}
                        onClick={() => navigateToSection(item.slug)}
                        sx={{
                          minHeight: 42,
                          mb: 0.5,
                          px: 1.5,
                          borderRadius: 1.5,
                          bgcolor: active
                            ? isDark
                              ? 'rgba(245, 242, 235, 0.08)'
                              : 'rgba(24, 23, 21, 0.06)'
                            : 'transparent',
                          '&.Mui-selected': {
                            bgcolor: isDark
                              ? 'rgba(245, 242, 235, 0.08)'
                              : 'rgba(24, 23, 21, 0.06)',
                          },
                          '&.Mui-selected:hover': {
                            bgcolor: isDark
                              ? 'rgba(245, 242, 235, 0.12)'
                              : 'rgba(24, 23, 21, 0.09)',
                          },
                        }}
                      >
                        <ListItemIcon
                          sx={{
                            minWidth: 32,
                            color: active ? 'accent.main' : 'text.secondary',
                          }}
                        >
                          {item.icon}
                        </ListItemIcon>
                        <ListItemText
                          primary={item.label}
                          slotProps={{
                            primary: {
                              sx: {
                                fontSize: '0.875rem',
                                fontWeight: active ? 600 : 400,
                                color: active ? 'text.primary' : 'text.secondary',
                              },
                            },
                          }}
                        />
                      </ListItemButton>
                    );
                  })}
                </List>
              </Box>
            ))}
          </Box>
        )}

        <Paper
          component="section"
          variant="outlined"
          aria-labelledby="settings-section-title"
          sx={{
            minWidth: 0,
            flex: 1,
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: 2.5,
            bgcolor: 'background.paper',
          }}
        >
          <Box sx={{ mb: 2.5 }}>
            <Typography component="h2" id="settings-section-title" variant="h4" sx={{ mb: 0.5 }}>
              {section.label}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {section.description}
            </Typography>
          </Box>
          <Divider sx={{ mb: 3 }} />
          {renderSection()}
        </Paper>
      </Box>

      <Dialog
        {...compactDialog}
        open={pendingSection !== null}
        onClose={() => setPendingSection(null)}
      >
        <DialogTitle>Discard unsaved changes?</DialogTitle>
        <DialogContent>
          Changes in this settings section have not been saved. Stay here to save them, or discard
          them and continue.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingSection(null)}>Stay here</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (pendingSection) {
                setSettingsDirty(false);
                navigate(`/settings/${pendingSection}`);
              }
              setPendingSection(null);
            }}
          >
            Discard changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SettingsPage;
