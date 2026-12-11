import { Box, Paper, Typography, useTheme } from '@mui/material';
import type React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
  compact = false,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Paper
      variant="outlined"
      sx={{
        p: compact ? 3 : { xs: 3.5, sm: 5 },
        textAlign: 'center',
        borderStyle: 'dashed',
        bgcolor: isDark ? 'rgba(38, 36, 32, 0.5)' : 'rgba(243, 239, 230, 0.45)',
      }}
    >
      {icon && (
        <Box aria-hidden="true" sx={{ color: 'text.secondary', mb: 1.25 }}>
          {icon}
        </Box>
      )}
      <Typography component="h2" variant="h5" gutterBottom>
        {title}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
          maxWidth: 520,
          mx: 'auto',
        }}
      >
        {description}
      </Typography>
      {(primaryAction || secondaryAction) && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            gap: 1.25,
            flexWrap: 'wrap',
            mt: 3,
          }}
        >
          {primaryAction}
          {secondaryAction}
        </Box>
      )}
    </Paper>
  );
};
