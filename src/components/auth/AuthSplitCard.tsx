import { Box, Paper, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import BrandedAuthAppBar from '../layout/BrandedAuthAppBar';

interface AuthSplitCardProps {
  title: string;
  description?: string;
  illustrationSrc?: string;
  children: React.ReactNode;
}

export const AuthSplitCard: React.FC<AuthSplitCardProps> = ({
  title,
  description,
  illustrationSrc,
  children,
}) => (
  <Box
    sx={{
      minHeight: '100dvh',
      bgcolor: 'background.default',
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    <BrandedAuthAppBar />

    <Box
      component="main"
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: { xs: 2, sm: 3 },
        py: { xs: 4, md: 6 },
      }}
    >
      <Grid
        container
        spacing={0}
        sx={{
          maxWidth: illustrationSrc ? 880 : 540,
          width: '100%',
          bgcolor: 'background.paper',
          boxShadow: 3,
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {illustrationSrc ? (
          <Grid
            size={{ xs: 12, md: 5 }}
            sx={{
              order: { xs: 2, md: 1 },
              bgcolor: '#F3EFE6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: { xs: 180, md: 420 },
              p: { xs: 2, md: 3 },
            }}
          >
            <Box
              component="img"
              src={illustrationSrc}
              alt=""
              sx={{
                width: '100%',
                maxWidth: { xs: 220, md: 320 },
                height: 'auto',
              }}
            />
          </Grid>
        ) : null}
        <Grid
          size={{ xs: 12, md: illustrationSrc ? 7 : 12 }}
          sx={{
            order: { xs: 1, md: 2 },
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Paper
            component="section"
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4.5 },
              width: '100%',
              maxWidth: illustrationSrc ? 420 : '100%',
              mx: 'auto',
            }}
          >
            <Typography component="h1" variant="h4" sx={{ mb: description ? 1 : 2 }}>
              {title}
            </Typography>
            {description ? (
              <Typography sx={{ color: 'text.secondary', mb: 3 }}>{description}</Typography>
            ) : null}
            {children}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  </Box>
);
