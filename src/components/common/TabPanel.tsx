import { Box, CircularProgress } from '@mui/material';
import type React from 'react';

export const TAB_PANEL_MIN_HEIGHT = 120;

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
  idPrefix?: string;
  padding?: number | { xs?: number; sm?: number };
  pt?: number;
}

export const TabPanel: React.FC<TabPanelProps> = ({
  children,
  value,
  index,
  idPrefix = 'tab',
  padding,
  pt,
}) => (
  <div
    role="tabpanel"
    hidden={value !== index}
    id={`${idPrefix}-tabpanel-${index}`}
    aria-labelledby={`${idPrefix}-tab-${index}`}
  >
    {value === index && (
      <Box
        sx={{
          ...(padding !== undefined ? { p: padding } : {}),
          ...(pt !== undefined ? { pt } : {}),
        }}
      >
        {children}
      </Box>
    )}
  </div>
);

interface DeferredTabPanelProps {
  children: React.ReactNode;
  renderedTab: number;
  tabIndex: number;
  idPrefix: string;
  isPending?: boolean;
  padding?: number | { xs?: number; sm?: number };
}

export const DeferredTabPanel: React.FC<DeferredTabPanelProps> = ({
  children,
  renderedTab,
  tabIndex,
  idPrefix,
  isPending = false,
  padding = 3,
}) => {
  if (renderedTab !== tabIndex) {
    return null;
  }

  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-tabpanel-${tabIndex}`}
      aria-labelledby={`${idPrefix}-tab-${tabIndex}`}
      aria-busy={isPending}
    >
      <Box
        sx={{
          p: padding,
          minHeight: TAB_PANEL_MIN_HEIGHT,
          opacity: isPending ? 0.6 : 1,
          transition: 'opacity 150ms',
        }}
      >
        {children}
      </Box>
    </div>
  );
};

export const TabPanelFallback: React.FC = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
    <CircularProgress size={32} />
  </Box>
);
