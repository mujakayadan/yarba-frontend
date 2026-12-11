import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import type React from 'react';
import { createContext, useContext, useEffect, useMemo } from 'react';
import { useUserProfile } from '../hooks/useUserProfile';
import { applyNativeShell } from '../platform/nativeShell';
import { type AppearanceMode, getPaletteMode, resolveAppearanceMode } from '../theme/appearance';
import { createAppTheme } from '../theme/createAppTheme';

interface AppearanceContextValue {
  appearance: AppearanceMode;
}

const AppearanceContext = createContext<AppearanceContextValue>({
  appearance: 'default',
});

export const useAppearance = (): AppearanceContextValue => useContext(AppearanceContext);

interface AppThemeProviderProps {
  children: React.ReactNode;
}

export const AppThemeProvider: React.FC<AppThemeProviderProps> = ({ children }) => {
  const { data: profile } = useUserProfile();
  const appearance = resolveAppearanceMode(profile?.system_preferences?.features);
  const paletteMode = getPaletteMode(appearance);

  const theme = useMemo(() => createAppTheme(paletteMode), [paletteMode]);

  useEffect(() => {
    void applyNativeShell(paletteMode);
  }, [paletteMode]);

  const contextValue = useMemo(() => ({ appearance }), [appearance]);

  return (
    <AppearanceContext.Provider value={contextValue}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppearanceContext.Provider>
  );
};
