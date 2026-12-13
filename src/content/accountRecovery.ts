import { SUPPORT_EMAIL } from '../constants/contact';

export { SUPPORT_EMAIL };

export const ACCOUNT_RECOVERY_TEXT = {
  forgotDescription:
    'Enter the email address for your account and we will send you a one-time password reset link.',
  resetMissing:
    'This password reset link is invalid or incomplete. Request a new one from the email address on your account.',
  resetExpired:
    'This password reset link is invalid, used, or expired. Request a new one. Reset links can only be used once.',
  linkingRequired:
    'This Google account is not linked to your Yarba account. Sign in with email and password instead, or reset your password.',
  requestNewPassword: 'Reset password',
  supportHint: 'Need help signing in? Contact support with reference',
  faqQuestion: 'How do I reset my password?',
  faqAnswer:
    'Use the Forgot password link on the sign-in page to request a one-time reset link for your email address. If you sign in with Google or Apple, continue using that provider.',
  supportTitle: 'Account access',
  supportBody:
    'Reset your password from the sign-in page, or sign in with Google or Apple if you registered with a provider.',
} as const;

export const buildAccessSupportReference = (at: Date = new Date()): string => {
  const year = at.getUTCFullYear();
  const month = String(at.getUTCMonth() + 1).padStart(2, '0');
  const day = String(at.getUTCDate()).padStart(2, '0');
  return `YARBA-ACCESS-${year}${month}${day}`;
};

export const buildAccessSupportMailto = (
  reference: string = buildAccessSupportReference()
): string => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(reference)}`;
