import {
  DeleteForever,
  Key as KeyIcon,
  Save as SaveIcon,
  VpnKey as TokenIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { changePassword } from '../../services/authService';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';
import { NATIVE_PASSWORD_POLICY_MESSAGE, validateNativePassword } from '../../utils/passwordPolicy';

interface UserPageProps {
  embedded?: boolean;
}

const UserPage: React.FC<UserPageProps> = () => {
  const { user, signOut } = useAuth();
  const { showSuccess, showError } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setError('Current password is required');
      return;
    }
    if (!newPassword) {
      setError('New password is required');
      return;
    }
    const passwordError = validateNativePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showSuccess('Password changed. For your security, sign in again.');
      await signOut();
    } catch (err: unknown) {
      const message = extractApiErrorMessage(err, 'Failed to change password');
      setError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  const passwordFields = [
    {
      label: 'Current Password',
      value: currentPassword,
      onChange: setCurrentPassword,
      visible: showCurrentPassword,
      toggle: () => setShowCurrentPassword((v) => !v),
      showLabel: 'Show current password',
      hideLabel: 'Hide current password',
    },
    {
      label: 'New Password',
      value: newPassword,
      onChange: setNewPassword,
      visible: showNewPassword,
      toggle: () => setShowNewPassword((v) => !v),
      showLabel: 'Show new password',
      hideLabel: 'Hide new password',
      helperText: NATIVE_PASSWORD_POLICY_MESSAGE,
    },
    {
      label: 'Confirm New Password',
      value: confirmPassword,
      onChange: setConfirmPassword,
      visible: showConfirmPassword,
      toggle: () => setShowConfirmPassword((v) => !v),
      showLabel: 'Show confirmed password',
      hideLabel: 'Hide confirmed password',
      error: newPassword !== confirmPassword && confirmPassword !== '',
      helperText:
        newPassword !== confirmPassword && confirmPassword !== '' ? "Passwords don't match" : '',
    },
  ];

  return (
    <Grid container spacing={4}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <TokenIcon color="primary" sx={{ mr: 1 }} />
            <Typography variant="h6">Agent Access Tokens</Typography>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            Create personal access tokens for apply automation agents. Tokens are scoped and can be
            revoked at any time.
          </Typography>
          <Button component={RouterLink} to="/user/agent-tokens" variant="outlined">
            Manage agent tokens
          </Button>
        </Paper>

        <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <KeyIcon color="primary" sx={{ mr: 1 }} />
            <Typography variant="h6">Change Password</Typography>
          </Box>
          <Divider sx={{ mb: 3 }} />

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleChangePassword}>
            <Stack spacing={3}>
              {passwordFields.map((field) => (
                <TextField
                  key={field.label}
                  label={field.label}
                  type={field.visible ? 'text' : 'password'}
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  fullWidth
                  required
                  error={field.error}
                  helperText={field.helperText}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={field.toggle}
                            edge="end"
                            aria-label={field.visible ? field.hideLabel : field.showLabel}
                          >
                            {field.visible ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              ))}

              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
              >
                {loading ? 'Changing Password...' : 'Change Password'}
              </Button>
            </Stack>
          </form>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Paper elevation={2} sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Account Information
          </Typography>
          <Divider sx={{ mb: 2 }} />

          {[
            { label: 'Email', value: user?.email || 'Not available' },
            { label: 'Username', value: user?.username || 'Not available' },
            {
              label: 'Last Login',
              value: formatDate(user?.last_login, { withTime: true, emptyText: 'Not available' }),
            },
          ].map(({ label, value }) => (
            <Box key={label} sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                {label}
              </Typography>
              <Typography variant="body1">{value}</Typography>
            </Box>
          ))}

          <Button
            color="error"
            variant="outlined"
            component={RouterLink}
            to="/settings/data-privacy"
            startIcon={<DeleteForever />}
            sx={{ minHeight: 44 }}
          >
            Delete account
          </Button>
        </Paper>
      </Grid>
    </Grid>
  );
};

export default UserPage;
