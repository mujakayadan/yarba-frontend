import { Divider, Typography } from '@mui/material';
import type React from 'react';

interface EditSectionHeaderProps {
  title: string;
  description?: string;
  first?: boolean;
}

export const EditSectionHeader: React.FC<EditSectionHeaderProps> = ({
  title,
  description,
  first = false,
}) => (
  <>
    <Typography variant="subtitle1" gutterBottom sx={{ mt: first ? 0 : 4 }}>
      {title}
    </Typography>
    {description && (
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
          marginBottom: '16px',
        }}
      >
        {description}
      </Typography>
    )}
    <Divider sx={{ mb: 3 }} />
  </>
);
