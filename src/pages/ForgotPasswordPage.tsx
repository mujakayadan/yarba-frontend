import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  InputAdornment,
  Link,
  TextField,
} from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import AccountRecoveryHelp from '../components/auth/AccountRecoveryHelp';
import { AuthSplitCard } from '../components/auth/AuthSplitCard';
import { ACCOUNT_RECOVERY_TEXT } from '../content/accountRecovery';
import { forgotPassword } from '../services/authService';
import { extractApiErrorMessage } from '../utils/apiErrors';

const PAGE_TEXT = {
  title: 'Forgot password?',
  description: ACCOUNT_RECOVERY_TEXT.forgotDescription,
  notice: ACCOUNT_RECOVERY_TEXT.forgotNotice,
  emailLabel: 'Email address',
  emailRequired: 'Enter your email address.',
  submit: 'Send reset instructions',
  submitting: 'Sending…',
  confirmation: 'If an account exists for that email, password reset instructions will be sent.',
  confirmationTitle: 'Check your email',
  confirmationBody: 'It can take a minute to arrive. Check spam if you do not see it.',
  sendError: 'Unable to send reset instructions. Check your connection and try again.',
  backToSignIn: 'Back to sign in',
  continueToSignIn: 'Continue to sign in',
  useDifferentEmail: 'Use a different email',
} as const;

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError(PAGE_TEXT.emailRequired);
      return;
    }

    setError(null);
    setConfirmation(null);
    setIsSubmitting(true);
    try {
      await forgotPassword(normalizedEmail);
      setConfirmation(PAGE_TEXT.confirmation);
    } catch (submitError: unknown) {
      setError(extractApiErrorMessage(submitError, PAGE_TEXT.sendError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const emailFieldError = error === PAGE_TEXT.emailRequired;

  return (
    <AuthSplitCard
      title={confirmation ? PAGE_TEXT.confirmationTitle : PAGE_TEXT.title}
      description={confirmation ? PAGE_TEXT.confirmationBody : PAGE_TEXT.description}
      illustrationSrc="/forgot-password.svg"
    >
      {confirmation ? (
        <>
          <Alert severity="success" sx={{ mb: 3 }}>
            {confirmation}
          </Alert>
          <Button
            component={RouterLink}
            to="/login"
            variant="contained"
            fullWidth
            sx={{ minHeight: 44 }}
          >
            {PAGE_TEXT.continueToSignIn}
          </Button>
          <Box sx={{ mt: 2 }}>
            <Link
              component="button"
              type="button"
              variant="body2"
              onClick={() => {
                setEmail('');
                setConfirmation(null);
                setError(null);
              }}
            >
              {PAGE_TEXT.useDifferentEmail}
            </Link>
          </Box>
        </>
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            {PAGE_TEXT.notice}
          </Alert>
          {error && !emailFieldError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : null}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <TextField
              required
              fullWidth
              id="reset-email"
              name="email"
              type="email"
              label={PAGE_TEXT.emailLabel}
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailFieldError) setError(null);
              }}
              disabled={isSubmitting}
              error={emailFieldError}
              helperText={emailFieldError ? error : undefined}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <MailOutlinedIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isSubmitting}
              startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : undefined}
              sx={{ mt: 2.5, minHeight: 44 }}
            >
              {isSubmitting ? PAGE_TEXT.submitting : PAGE_TEXT.submit}
            </Button>
          </Box>

          <Box sx={{ mt: 3 }}>
            <Link component={RouterLink} to="/login" variant="body2">
              {PAGE_TEXT.backToSignIn}
            </Link>
          </Box>
          <Box sx={{ mt: 2 }}>
            <AccountRecoveryHelp />
          </Box>
        </>
      )}
    </AuthSplitCard>
  );
};

export default ForgotPasswordPage;
