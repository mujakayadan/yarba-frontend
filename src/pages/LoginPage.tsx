import { Box } from '@mui/material';
import type React from 'react';
import AuthForm from '../components/auth/auth';
import BrandedAuthAppBar from '../components/layout/BrandedAuthAppBar';
import Footer from '../components/layout/Footer';
import { SAFE_AREA } from '../theme/safeArea';

interface LoginPageProps {
  authMode?: 'login' | 'register';
}

const LoginPage: React.FC<LoginPageProps> = ({ authMode = 'login' }) => {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
      }}
    >
      <BrandedAuthAppBar />

      <Box
        component="main"
        sx={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          px: {
            xs: `max(16px, ${SAFE_AREA.left})`,
            sm: 3,
            md: 4,
          },
          py: { xs: 3, sm: 5, md: 6 },
        }}
      >
        <AuthForm initialMode={authMode} />
      </Box>
      <Footer />
    </Box>
  );
};

export default LoginPage;
