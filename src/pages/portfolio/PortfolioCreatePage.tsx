import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SectionsEditor } from '../../components/sections/SectionsEditor';
import { useToast } from '../../contexts/ToastContext';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { createPortfolio } from '../../services/portfolioService';
import {
  createEmptySection,
  normalizeClientSections,
  type PortfolioSection,
} from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const PortfolioCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { showError } = useToast();
  const [loading, setLoading] = useState(false);
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const [error, setError] = useState<string | null>(null);
  const [sections, setSections] = useState<PortfolioSection[]>(() => [
    createEmptySection('Summary', 'summary', 0),
    createEmptySection('Skills', 'grouped_tags', 1),
    createEmptySection('Experience', 'timeline', 2),
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await createPortfolio({
        ...(profile?._id ? { profile_id: profile._id } : {}),
        sections: normalizeClientSections(sections),
      });
      queryClient.setQueryData(portfolioKeys.user(), response);
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
      navigate('/portfolio');
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, 'Failed to create portfolio. Please try again.');
      setError(msg);
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (profileLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 960,
        mx: 'auto',
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 4, sm: 5 },
      }}
    >
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/portfolio')} sx={{ mb: 2 }}>
        Back to Portfolio
      </Button>

      <Paper elevation={2} sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography component="h1" variant="h5" gutterBottom>
          Create Portfolio
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
          Add, rename, reorder, or remove sections to fit your field. You can always import resumes
          or transcripts later.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <SectionsEditor sections={sections} onChange={setSections} />

          <Box
            sx={{
              mt: 4,
              display: 'flex',
              flexDirection: { xs: 'column-reverse', sm: 'row' },
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Button variant="outlined" onClick={() => navigate('/portfolio')} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? <CircularProgress size={22} color="inherit" /> : 'Create Portfolio'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default PortfolioCreatePage;
