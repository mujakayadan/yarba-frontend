import { ExitToApp as LogoutIcon, Settings as SettingsIcon } from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
  useTheme,
} from '@mui/material';
import type React from 'react';
import { type ReactNode, useEffect, useState } from 'react';
import { Outlet, Link as RouterLink, useLocation } from 'react-router-dom';
import { env, isDev, isNonLocalDevApiUrl } from '../../config/env';
import { useAuth } from '../../contexts/AuthContext';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import { useUserProfile } from '../../hooks/useUserProfile';
import { SERIF_FONT_FAMILY } from '../../theme/fonts';
import { touchTargetSx } from '../../theme/mobileUi';
import { SAFE_AREA } from '../../theme/safeArea';
import Footer from './Footer';
import { ProfileMenuAppearance } from './ProfileMenuAppearance';

const navItems = [
  { text: 'Overview', path: '/dashboard' },
  { text: 'Portfolio', path: '/portfolio' },
  { text: 'Resumes', path: '/resumes' },
  { text: 'Cover Letters', path: '/cover-letters' },
  { text: 'Applications', path: '/applications' },
  { text: 'Website', path: '/website' },
  { text: 'Settings', path: '/settings' },
];

interface MainLayoutProps {
  children?: ReactNode;
  hideDrawer?: boolean;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, hideDrawer = false }) => {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { data: profile, dataUpdatedAt } = useUserProfile();
  const [imageVersion, setImageVersion] = useState<number>(() => Date.now());
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const [imageError, setImageError] = useState(false);
  const showNonLocalApiWarning = isNonLocalDevApiUrl(env.apiUrl, isDev);
  useKeyboardInset();

  useEffect(() => {
    if (profile?.profile_picture_key) {
      setImageError(false);
      setImageVersion(dataUpdatedAt || Date.now());
    }
  }, [profile?.profile_picture_key, dataUpdatedAt]);

  const handleProfileClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const isNavItemSelected = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const showWorkspaceNav = Boolean(user) && !hideDrawer;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: (t) => t.zIndex.appBar,
          pt: SAFE_AREA.top,
          bgcolor: isDark ? 'rgba(22, 21, 19, 0.88)' : 'rgba(250, 248, 244, 0.88)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            maxWidth: 1360,
            mx: 'auto',
            px: {
              xs: `max(16px, ${SAFE_AREA.left})`,
              sm: 2.5,
              lg: 3,
            },
            minHeight: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box
            component={RouterLink}
            to={user ? '/dashboard' : '/'}
            aria-label="Yarba home"
            sx={{
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: 0.75,
              textDecoration: 'none',
              color: 'text.primary',
              flexShrink: 0,
            }}
          >
            <Typography
              component="span"
              sx={{
                fontFamily: SERIF_FONT_FAMILY,
                fontSize: '1.5rem',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1,
                color: 'text.primary',
              }}
            >
              yarba
            </Typography>
            <Box
              component="span"
              sx={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                bgcolor: 'accent.main',
                display: 'inline-block',
                mb: '1px',
              }}
            />
          </Box>

          {showWorkspaceNav && (
            <Box
              component="nav"
              aria-label="Workspace navigation"
              sx={{
                display: { xs: 'none', md: 'flex' },
                alignItems: 'center',
                gap: 0.5,
                flex: 1,
                justifyContent: 'center',
              }}
            >
              {navItems.map((item) => {
                const active = isNavItemSelected(item.path);
                return (
                  <Box
                    key={item.path}
                    component={RouterLink}
                    to={item.path}
                    sx={{
                      px: 1.5,
                      py: 0.75,
                      borderRadius: 1.5,
                      fontSize: '0.875rem',
                      fontWeight: active ? 600 : 400,
                      textDecoration: 'none',
                      color: active ? 'text.primary' : 'text.secondary',
                      bgcolor: active
                        ? isDark
                          ? 'rgba(245, 242, 235, 0.08)'
                          : 'rgba(24, 23, 21, 0.06)'
                        : 'transparent',
                      transition: 'color 0.15s ease, background-color 0.15s ease',
                      '&:hover': {
                        color: 'text.primary',
                        bgcolor: isDark ? 'rgba(245, 242, 235, 0.06)' : 'rgba(24, 23, 21, 0.04)',
                      },
                    }}
                  >
                    {item.text}
                  </Box>
                );
              })}
            </Box>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
            {user ? (
              <>
                <IconButton
                  onClick={handleProfileClick}
                  size="small"
                  aria-controls={open ? 'profile-menu' : undefined}
                  aria-haspopup="true"
                  aria-expanded={open ? 'true' : undefined}
                  aria-label="Account menu"
                  sx={{
                    ...touchTargetSx,
                    p: 0.5,
                    borderRadius: '50%',
                  }}
                >
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '1px solid',
                      borderColor: 'divider',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {profile?.profile_picture_key && !imageError ? (
                      <img
                        src={`${env.cloudfrontUrl}${profile.profile_picture_key}?v=${imageVersion}`}
                        alt={profile?.personal_information?.full_name || 'User profile'}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center',
                        }}
                        loading="eager"
                        referrerPolicy="no-referrer"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <Avatar
                        sx={{
                          bgcolor: isDark ? 'rgba(245, 242, 235, 0.12)' : '#EFECE4',
                          color: 'text.primary',
                          width: '100%',
                          height: '100%',
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        {profile?.personal_information?.full_name?.charAt(0).toUpperCase() ||
                          user?.username?.charAt(0).toUpperCase() ||
                          'U'}
                      </Avatar>
                    )}
                  </Box>
                </IconButton>

                <Menu
                  id="profile-menu"
                  anchorEl={anchorEl}
                  open={open}
                  onClose={handleClose}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 1,
                        minWidth: 230,
                      },
                    },
                  }}
                  transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                  anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                >
                  <Box sx={{ px: 2, pt: 1.5, pb: 1.25 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {profile?.personal_information?.full_name || user.username}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: 'text.secondary', wordBreak: 'break-all', display: 'block' }}
                    >
                      {user.email || profile?.personal_information?.email || ''}
                    </Typography>
                  </Box>
                  <ProfileMenuAppearance onClose={handleClose} />
                  <MenuItem
                    onClick={handleClose}
                    component={RouterLink}
                    to="/settings/account-security"
                  >
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <SettingsIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Account & Security" />
                  </MenuItem>
                  <Divider />
                  <MenuItem
                    onClick={() => {
                      handleClose();
                      signOut();
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <LogoutIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Sign out" />
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button
                  component={RouterLink}
                  to="/login"
                  variant="text"
                  size="small"
                  sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
                >
                  Sign in
                </Button>
                <Button component={RouterLink} to="/register" variant="contained" size="small">
                  Get started
                </Button>
              </>
            )}
          </Box>
        </Box>

        {showWorkspaceNav && (
          <Box
            component="nav"
            aria-label="Mobile workspace navigation"
            sx={{
              display: { xs: 'flex', md: 'none' },
              overflowX: 'auto',
              gap: 0.75,
              px: { xs: `max(16px, ${SAFE_AREA.left})`, sm: 3 },
              py: 1,
              borderTop: '1px solid',
              borderColor: 'divider',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {navItems.map((item) => {
              const active = isNavItemSelected(item.path);
              return (
                <Box
                  key={item.path}
                  component={RouterLink}
                  to={item.path}
                  sx={{
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 999,
                    fontSize: '0.8125rem',
                    fontWeight: active ? 600 : 400,
                    whiteSpace: 'nowrap',
                    textDecoration: 'none',
                    color: active ? 'text.primary' : 'text.secondary',
                    border: '1px solid',
                    borderColor: active ? 'text.primary' : 'divider',
                    bgcolor: active
                      ? isDark
                        ? 'rgba(245, 242, 235, 0.08)'
                        : 'rgba(24, 23, 21, 0.05)'
                      : 'transparent',
                  }}
                >
                  {item.text}
                </Box>
              );
            })}
          </Box>
        )}
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: '100%',
          maxWidth: 1360,
          mx: 'auto',
          px: {
            xs: `max(16px, ${SAFE_AREA.left})`,
            sm: 2.5,
            lg: 3,
          },
          pt: { xs: 2.5, sm: 3.5 },
          pb: `calc(40px + var(--keyboard-inset, 0px))`,
        }}
      >
        {showNonLocalApiWarning && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            Local development build is connected to remote API: <strong>{env.apiUrl}</strong>
          </Alert>
        )}
        {children || <Outlet />}
      </Box>

      <Footer />
    </Box>
  );
};

export default MainLayout;
