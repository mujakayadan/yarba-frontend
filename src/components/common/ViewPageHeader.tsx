import { Box, Typography } from '@mui/material';
import type React from 'react';

interface ViewPageHeaderProps {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export const ViewPageHeader: React.FC<ViewPageHeaderProps> = ({
  title,
  description,
  action,
  secondaryAction,
}) => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: { xs: 'flex-start', sm: 'flex-end' },
      pb: 2.5,
      mb: 3.5,
      borderBottom: '1px solid',
      borderColor: 'divider',
      gap: 2,
      flexWrap: 'wrap',
    }}
  >
    <Box sx={{ minWidth: 0, flex: '1 1 280px' }}>
      <Typography component="h1" variant="h3" sx={{ fontSize: { xs: '1.625rem', sm: '2rem' } }}>
        {title}
      </Typography>
      {description && (
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            mt: 0.75,
            maxWidth: 680,
          }}
        >
          {description}
        </Typography>
      )}
    </Box>
    {(secondaryAction || action) && (
      <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', alignItems: 'center' }}>
        {secondaryAction}
        {action}
      </Box>
    )}
  </Box>
);
