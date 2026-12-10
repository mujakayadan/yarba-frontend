import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SkillsEditor } from '../../components/career/CareerSectionsEditor';
import type { SkillCategoryData } from '../../components/career/careerSections';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { createPortfolio } from '../../services/portfolioService';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const PortfolioCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileIsError,
    error: profileQueryError,
  } = useUserProfile();
  const [error, setError] = useState<string | null>(null);
  const [portfolioName, setPortfolioName] = useState('');
  const [skills, setSkills] = useState<SkillCategoryData[]>([
    { category: 'Technical Skills', skills: [] },
    { category: 'Soft Skills', skills: [] },
  ]);

  useEffect(() => {
    if (profileIsError) {
      const status = (profileQueryError as { response?: { status?: number } })?.response?.status;
      setError(
        status === 404
          ? 'You need to create a profile before creating a portfolio.'
          : 'Failed to load user profile. Please try again.'
      );
    }
  }, [profileIsError, profileQueryError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setError('You need a profile before creating a portfolio.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const trimmedName = portfolioName.trim();
      const response = await createPortfolio({
        profile_id: profile._id,
        ...(trimmedName ? { portfolio_name: trimmedName } : {}),
        skills: skills.filter((c) => c.skills.length > 0),
        work_experience: [],
        education: [],
        projects: [],
        certifications: [],
        awards: [],
        publications: [],
      });
      queryClient.setQueryData(portfolioKeys.user(), response);
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
      navigate('/portfolio');
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to create portfolio. Please try again.'));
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

  if (!profile) {
    return (
      <Box sx={{ p: 3, px: { xs: 2.5, sm: 3 } }}>
        <Paper elevation={3} sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
          <Typography variant="h5" gutterBottom>
            Create Portfolio
          </Typography>
          <Alert severity="warning" sx={{ mb: 3 }}>
            You need to create a profile before creating a portfolio.
          </Alert>
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <Button variant="contained" onClick={() => navigate('/settings/personal')}>
              Add personal information
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 800,
        mx: 'auto',
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/portfolio')} sx={{ mb: 2 }}>
        Back to Portfolio
      </Button>

      <Paper elevation={3} sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
        <Typography variant="body1" sx={{ color: 'text.secondary', mb: 2 }}>
          Start by adding your skills. You can add more details like work experience, education, and
          projects later.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            label="Portfolio Name"
            value={portfolioName}
            onChange={(e) => setPortfolioName(e.target.value)}
            placeholder="e.g., Software Engineering Portfolio"
            variant="outlined"
            size="small"
            fullWidth
            sx={{ mt: 1 }}
          />
          <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
            Skills
          </Typography>
          <Divider sx={{ mb: 3 }} />

          <SkillsEditor items={skills} onChange={setSkills} />

          <Box
            sx={{
              mt: 4,
              display: 'flex',
              flexDirection: { xs: 'column-reverse', sm: 'row' },
              justifyContent: 'space-between',
              gap: 1.5,
              '& .MuiButton-root': { width: { xs: '100%', sm: 'auto' } },
            }}
          >
            <Button variant="outlined" onClick={() => navigate('/portfolio')} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" color="primary" disabled={loading}>
              {loading ? <CircularProgress size={24} /> : 'Create Portfolio'}
            </Button>
          </Box>
        </Box>
      </Paper>

      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2, textAlign: 'center' }}>
        You'll be able to add work experience, education, and other details after creating your
        portfolio.
      </Typography>
    </Box>
  );
};

export default PortfolioCreatePage;
