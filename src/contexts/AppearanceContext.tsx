import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import type React from 'react';
import { createContext, useContext, useEffect, useMemo } from 'react';
import { useUserProfile } from '../hooks/useUserProfile';
import { applyNativeShell } from '../platform/nativeShell';
import {
  type AppearanceMode,
  getNavVariant,
  getPaletteMode,
  type NavVariant,
  resolveAppearanceMode,
} from '../theme/appearance';
import { createAppTheme } from '../theme/createAppTheme';

interface AppearanceContextValue {
  appearance: AppearanceMode;
  navVariant: NavVariant;
}

const AppearanceContext = createContext<AppearanceContextValue>({
  appearance: 'default',
  navVariant: 'gradient',
});

export const useAppearance = (): AppearanceContextValue => useContext(AppearanceContext);

interface AppThemeProviderProps {
  children: React.ReactNode;
}

export const AppThemeProvider: React.FC<AppThemeProviderProps> = ({ children }) => {
  const { data: profile } = useUserProfile();
  const appearance = resolveAppearanceMode(profile?.system_preferences?.features);
  const navVariant = getNavVariant(appearance);
  const paletteMode = getPaletteMode(appearance);

  const theme = useMemo(() => createAppTheme(paletteMode), [paletteMode]);

  useEffect(() => {
    void applyNativeShell(paletteMode);
  }, [paletteMode]);

  const contextValue = useMemo(() => ({ appearance, navVariant }), [appearance, navVariant]);

  return (
    <AppearanceContext.Provider value={contextValue}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppearanceContext.Provider>
  );
};
