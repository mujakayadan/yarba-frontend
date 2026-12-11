import { Box, Typography, useTheme } from '@mui/material';
import type React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { SERIF_FONT_FAMILY } from '../../theme/fonts';
import { SAFE_AREA } from '../../theme/safeArea';

const BrandedAuthAppBar: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: (t) => t.zIndex.appBar,
        pt: SAFE_AREA.top,
        bgcolor: isDark ? 'rgba(22, 21, 19, 0.88)' : 'rgba(250, 248, 244, 0.88)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          maxWidth: 1360,
          mx: 'auto',
          minHeight: 60,
          px: { xs: `max(16px, ${SAFE_AREA.left})`, sm: 3 },
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Box
          component={RouterLink}
          to="/"
          aria-label="Yarba home"
          sx={{
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: 0.75,
            textDecoration: 'none',
            color: 'text.primary',
          }}
        >
          <Typography
            component="span"
            sx={{
              fontFamily: SERIF_FONT_FAMILY,
              fontSize: '1.5rem',
              fontWeight: 600,
              letterSpacing: '-0.03em',
              lineHeight: 1,
            }}
          >
            yarba
          </Typography>
          <Box
            component="span"
            sx={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              bgcolor: 'accent.main',
              display: 'inline-block',
              mb: '1px',
            }}
          />
        </Box>
      </Box>
    </Box>
  );
};

export default BrandedAuthAppBar;
