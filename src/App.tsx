import type React from 'react';
import { lazy, Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppThemeProvider } from './contexts/AppearanceContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import {
  PrivacyPreferencesProvider,
  usePrivacyPreferences,
} from './contexts/PrivacyPreferencesContext';
import { ToastProvider } from './contexts/ToastContext';
import { NativeLifecycle } from './platform/NativeLifecycle';
import { NativeUrlHandlers } from './platform/NativeUrlHandlers';
import { isNativeRuntime } from './platform/nativeRuntime';
import { AppQueryProvider } from './providers/QueryProvider';
import AppRoutes from './routes/AppRoutes';

const Analytics = lazy(() =>
  import('@vercel/analytics/react').then((module) => ({ default: module.Analytics }))
);

const OptionalAnalytics: React.FC = () => {
  const { analyticsEnabled } = usePrivacyPreferences();
  if (isNativeRuntime() || !analyticsEnabled) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <Analytics />
    </Suspense>
  );
};

const UserPrivacyPreferences: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  return <PrivacyPreferencesProvider subjectId={user?.id}>{children}</PrivacyPreferencesProvider>;
};

const App: React.FC = () => (
  <ErrorBoundary>
    <AppQueryProvider>
      <ToastProvider>
        <AuthProvider>
          <NativeLifecycle />
          <AppThemeProvider>
            <BrowserRouter>
              <UserPrivacyPreferences>
                <NativeUrlHandlers />
                <AppRoutes />
                <OptionalAnalytics />
              </UserPrivacyPreferences>
            </BrowserRouter>
          </AppThemeProvider>
        </AuthProvider>
      </ToastProvider>
    </AppQueryProvider>
  </ErrorBoundary>
);

export default App;
