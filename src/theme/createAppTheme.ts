import { createTheme, type PaletteMode } from '@mui/material/styles';
import { SANS_FONT_FAMILY, SERIF_FONT_FAMILY } from './fonts';
import { brandColors, darkColors } from './tokens';

const sharedTypography = {
  fontFamily: SANS_FONT_FAMILY,
  h1: {
    fontFamily: SERIF_FONT_FAMILY,
    fontWeight: 500,
    fontSize: '2.75rem',
    lineHeight: 1.12,
    letterSpacing: '-0.025em',
  },
  h2: {
    fontFamily: SERIF_FONT_FAMILY,
    fontWeight: 500,
    fontSize: '2.125rem',
    lineHeight: 1.18,
    letterSpacing: '-0.02em',
  },
  h3: {
    fontFamily: SERIF_FONT_FAMILY,
    fontWeight: 500,
    fontSize: '1.75rem',
    lineHeight: 1.24,
    letterSpacing: '-0.015em',
  },
  h4: {
    fontFamily: SERIF_FONT_FAMILY,
    fontWeight: 500,
    fontSize: '1.5rem',
    lineHeight: 1.28,
    letterSpacing: '-0.012em',
  },
  h5: {
    fontFamily: SERIF_FONT_FAMILY,
    fontWeight: 500,
    fontSize: '1.25rem',
    lineHeight: 1.32,
    letterSpacing: '-0.01em',
  },
  h6: {
    fontFamily: SANS_FONT_FAMILY,
    fontWeight: 600,
    fontSize: '1rem',
    lineHeight: 1.4,
    letterSpacing: '-0.005em',
  },
  subtitle1: { fontWeight: 500, fontSize: '1rem', lineHeight: 1.5 },
  subtitle2: { fontWeight: 600, fontSize: '0.875rem', lineHeight: 1.45 },
  body1: { fontWeight: 400, fontSize: '0.96875rem', lineHeight: 1.65 },
  body2: { fontWeight: 400, fontSize: '0.875rem', lineHeight: 1.55 },
  overline: {
    fontWeight: 600,
    fontSize: '0.6875rem',
    letterSpacing: '0.09em',
    lineHeight: 1.4,
  },
  button: {
    fontWeight: 500,
    fontSize: '0.875rem',
    textTransform: 'none' as const,
    letterSpacing: '-0.005em',
  },
};

const lightPalette = {
  mode: 'light' as const,
  primary: {
    main: brandColors.primaryMain,
    light: brandColors.primaryLight,
    dark: brandColors.primaryDark,
    contrastText: '#FAF8F4',
  },
  secondary: {
    main: brandColors.secondaryMain,
    light: brandColors.secondaryLight,
    dark: brandColors.secondaryDark,
    contrastText: '#FFFFFF',
  },
  accent: {
    main: brandColors.accentMain,
    light: brandColors.accentLight,
    dark: brandColors.accentDark,
    contrastText: '#FFFFFF',
  },
  background: {
    default: brandColors.backgroundDefault,
    paper: brandColors.backgroundPaper,
  },
  text: {
    primary: brandColors.textPrimary,
    secondary: brandColors.textSecondary,
  },
  error: { main: brandColors.errorMain },
  warning: { main: brandColors.warningMain },
  info: { main: brandColors.infoMain },
  success: { main: brandColors.successMain },
  divider: brandColors.borderHairline,
};

const darkPalette = {
  mode: 'dark' as const,
  primary: {
    main: darkColors.primaryMain,
    light: darkColors.primaryLight,
    dark: darkColors.primaryDark,
    contrastText: '#161513',
  },
  secondary: {
    main: darkColors.secondaryMain,
    light: darkColors.secondaryLight,
    dark: darkColors.secondaryDark,
    contrastText: '#161513',
  },
  accent: {
    main: darkColors.accentMain,
    light: darkColors.accentLight,
    dark: darkColors.accentDark,
    contrastText: '#161513',
  },
  background: {
    default: darkColors.backgroundDefault,
    paper: darkColors.backgroundPaper,
  },
  text: {
    primary: darkColors.textPrimary,
    secondary: darkColors.textSecondary,
  },
  error: { main: darkColors.errorMain },
  warning: { main: darkColors.warningMain },
  info: { main: darkColors.infoMain },
  success: { main: darkColors.successMain },
  divider: darkColors.borderHairline,
};

const baseShadows = createTheme().shadows;

export const createAppTheme = (mode: PaletteMode = 'light') => {
  const isDark = mode === 'dark';
  const hairline = isDark ? darkColors.borderHairline : brandColors.borderHairline;
  const subtleBg = isDark ? darkColors.backgroundSubtle : brandColors.backgroundSubtle;
  const surfaceBg = isDark ? darkColors.backgroundPaper : brandColors.backgroundPaper;
  const hoverBg = isDark ? 'rgba(245, 242, 235, 0.06)' : 'rgba(24, 23, 21, 0.04)';

  return createTheme({
    palette: isDark ? darkPalette : lightPalette,
    typography: sharedTypography,
    shape: { borderRadius: 10 },
    shadows: baseShadows,
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: isDark ? darkColors.backgroundDefault : brandColors.backgroundDefault,
            color: isDark ? darkColors.textPrimary : brandColors.textPrimary,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            textTransform: 'none',
            fontWeight: 500,
            padding: '8px 18px',
            transition: 'background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease',
            '&:hover': {
              boxShadow: 'none',
            },
          },
          contained: {
            '&.MuiButton-colorPrimary': {
              backgroundColor: isDark ? darkColors.primaryMain : brandColors.primaryMain,
              color: isDark ? '#161513' : '#FAF8F4',
              '&:hover': {
                backgroundColor: isDark ? '#FFFFFF' : '#2E2A26',
              },
            },
          },
          outlined: {
            borderColor: hairline,
            '&:hover': {
              borderColor: isDark ? 'rgba(245, 240, 230, 0.28)' : '#C8C1B2',
              backgroundColor: hoverBg,
            },
          },
          text: {
            '&:hover': {
              backgroundColor: hoverBg,
            },
          },
        },
      },
      MuiContainer: {
        styleOverrides: {
          root: {
            paddingLeft: 0,
            paddingRight: 0,
            maxWidth: '100% !important',
          },
        },
      },
      MuiSnackbar: {
        defaultProps: {
          anchorOrigin: { vertical: 'top', horizontal: 'center' },
        },
      },
      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: 12,
            border: `1px solid ${hairline}`,
            backgroundColor: surfaceBg,
            boxShadow: 'none',
            backgroundImage: 'none',
            overflow: 'hidden',
            transition: 'border-color 0.16s ease, background-color 0.16s ease',
            '&:hover': {
              borderColor: isDark ? 'rgba(245, 240, 230, 0.24)' : '#CFC9BC',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
          rounded: {
            borderRadius: 12,
          },
          outlined: {
            borderColor: hairline,
          },
          elevation1: {
            boxShadow: 'none',
            border: `1px solid ${hairline}`,
          },
          elevation2: {
            boxShadow: 'none',
            border: `1px solid ${hairline}`,
          },
          elevation3: {
            boxShadow: 'none',
            border: `1px solid ${hairline}`,
          },
        },
      },
      MuiAccordion: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            border: `1px solid ${hairline}`,
            borderRadius: '10px !important',
            boxShadow: 'none',
            '&:before': { display: 'none' },
            '& + &': { marginTop: 12 },
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 14,
            border: `1px solid ${hairline}`,
            boxShadow: isDark
              ? '0 24px 48px rgba(0, 0, 0, 0.55)'
              : '0 24px 48px rgba(24, 23, 21, 0.12)',
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 12,
            border: `1px solid ${hairline}`,
            boxShadow: isDark
              ? '0 12px 32px rgba(0, 0, 0, 0.5)'
              : '0 12px 32px rgba(24, 23, 21, 0.08)',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.02)' : '#FFFFFF',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: hairline,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? 'rgba(245, 240, 230, 0.28)' : '#C8C1B2',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? darkColors.accentMain : brandColors.accentMain,
              borderWidth: 1.5,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 500,
          },
          outlined: {
            borderColor: hairline,
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            backgroundColor: subtleBg,
            borderRadius: 999,
          },
          bar: {
            backgroundColor: isDark ? darkColors.accentMain : brandColors.accentMain,
            borderRadius: 999,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 2,
            backgroundColor: isDark ? darkColors.accentMain : brandColors.accentMain,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 500,
            minHeight: 44,
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            boxShadow: 'none',
            backgroundColor: 'transparent',
            backgroundImage: 'none',
            color: isDark ? darkColors.textPrimary : brandColors.textPrimary,
          },
        },
      },
      MuiToolbar: {
        styleOverrides: {
          root: {
            minHeight: '56px',
            '@media (min-width: 600px)': { minHeight: '56px' },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            transition: 'background-color 0.15s ease',
            '&.Mui-selected': {
              backgroundColor: subtleBg,
              '&:hover': {
                backgroundColor: subtleBg,
              },
            },
            '&:hover': {
              backgroundColor: hoverBg,
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            transition: 'background-color 0.15s ease, color 0.15s ease',
            '&:hover': {
              backgroundColor: hoverBg,
            },
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            border: `1px solid ${hairline}`,
          },
        },
      },
    },
  });
};
