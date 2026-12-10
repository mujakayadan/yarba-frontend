import { Alert, Button, Stack, Typography } from '@mui/material';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { useQuery } from '@tanstack/react-query';
import type React from 'react';
import { Navigate, Link as RouterLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { legalKeys } from '../../lib/queryKeys';
import { getLegalAcceptanceStatus } from '../../services/legalService';
import LegalAcceptanceGate from '../legal/LegalAcceptanceGate';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, loading, isOfflineMode, setupRoute, refreshConnectivity } = useAuth();
  const location = useLocation();
  const isLegalAccessExempt = location.pathname === '/settings/data-privacy';
  const legalAcceptance = useQuery({
    queryKey: legalKeys.acceptance(),
    queryFn: getLegalAcceptanceStatus,
    enabled: isAuthenticated && !isOfflineMode && !isLegalAccessExempt,
    staleTime: 5 * 60 * 1000,
  });

  // If the app is still loading auth state, show spinner
  if (loading) {
    return (
      <Box
        sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // Handle offline mode more gracefully - if offline, show a message instead of redirecting
  if (isOfflineMode) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          p: 3,
        }}
      >
        <Alert severity="warning" sx={{ mb: 2, width: '100%', maxWidth: 500 }}>
          You appear to be offline. Some features may be limited.
        </Alert>

        {!isAuthenticated ? (
          <>
            <Typography variant="h6" gutterBottom>
              Authentication Required
            </Typography>
            <Typography variant="body1" sx={{ maxWidth: 500, textAlign: 'center' }}>
              This page requires authentication, but we can&apos;t connect to our servers. Please
              check your internet connection and try again.
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
              <Button variant="contained" onClick={() => void refreshConnectivity()}>
                Try again
              </Button>
              <Button
                component={RouterLink}
                to="/login"
                state={{ from: location, offline: true }}
                variant="outlined"
              >
                Sign in
              </Button>
            </Stack>
          </>
        ) : (
          <>
            <Typography variant="h6" gutterBottom>
              Connection required
            </Typography>
            <Typography variant="body1">
              Reconnect before opening protected Yarba data. This lets us verify your account and
              current policy status.
            </Typography>
            <Button variant="contained" sx={{ mt: 2 }} onClick={() => void refreshConnectivity()}>
              Try again
            </Button>
          </>
        )}
      </Box>
    );
  }

  // Normal case - if not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isLegalAccessExempt) {
    return <>{children}</>;
  }

  // If authenticated, check for pending setup step before rendering children
  if (setupRoute && location.pathname !== setupRoute) {
    return <Navigate to={setupRoute} replace />;
  }

  if (legalAcceptance.isPending) {
    return (
      <Box
        sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}
      >
        <CircularProgress aria-label="Checking policy acknowledgement" />
      </Box>
    );
  }

  if (legalAcceptance.isError) {
    return (
      <Box sx={{ maxWidth: 560, mx: 'auto', p: 3, mt: 8 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void legalAcceptance.refetch()}>
              Retry
            </Button>
          }
        >
          We could not verify your policy acknowledgement. Retry to continue securely.
        </Alert>
      </Box>
    );
  }

  if (legalAcceptance.data.requires_acceptance) {
    return <LegalAcceptanceGate />;
  }

  // If authenticated and not loading, and no pending setup step, render the children components
  return <>{children}</>;
};
