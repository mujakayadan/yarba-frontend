import {
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { createPortfolio } from '../../services/portfolioService';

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

  // Basic form state
  const [portfolioName, setPortfolioName] = useState('');
  const [skills, setSkills] = useState<Array<{ category: string; skills: string[] }>>([
    { category: 'Technical Skills', skills: [] },
    { category: 'Soft Skills', skills: [] },
  ]);
  const [newSkill, setNewSkill] = useState('');
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0);

  useEffect(() => {
    if (profileIsError) {
      const err = profileQueryError as { response?: { status?: number } };
      if (err?.response?.status === 404) {
        setError('You need to create a profile before creating a portfolio.');
      } else {
        setError('Failed to load user profile. Please try again.');
      }
    }
  }, [profileIsError, profileQueryError]);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;

    setSkills((prevSkills) =>
      prevSkills.map((category, index) =>
        index === selectedCategoryIndex && !category.skills.includes(trimmed)
          ? { ...category, skills: [...category.skills, trimmed] }
          : category
      )
    );

    setNewSkill('');
  };

  const handleDeleteSkill = (categoryIndex: number, skillIndex: number) => {
    setSkills((prevSkills) =>
      prevSkills.map((category, index) =>
        index === categoryIndex
          ? { ...category, skills: category.skills.filter((_, idx) => idx !== skillIndex) }
          : category
      )
    );
  };

  const handleNewCategoryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const categoryIndex = parseInt(e.target.value);
    setSelectedCategoryIndex(categoryIndex);
  };

  const handleAddCategory = () => {
    setSkills((prev) => [...prev, { category: `Category ${prev.length + 1}`, skills: [] }]);
  };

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
      const portfolioData = {
        profile_id: profile._id,
        ...(trimmedName ? { portfolio_name: trimmedName } : {}),
        skills: skills
          .filter((category) => category.skills.length > 0)
          .map((category) => ({
            category: category.category,
            skills: category.skills,
          })),
        work_experience: [],
        education: [],
        projects: [],
        certifications: [],
        awards: [],
        publications: [],
      };

      const response = await createPortfolio(portfolioData);
      queryClient.setQueryData(portfolioKeys.user(), response);
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });

      navigate('/portfolio');
    } catch (err: any) {
      console.error('Failed to create portfolio:', err);
      setError(err.response?.data?.detail || 'Failed to create portfolio. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/portfolio');
  };

  if (profileLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  // If no profile exists, show message to create profile first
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
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate('/settings/personal')}
            >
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
      <Button startIcon={<ArrowBackIcon />} onClick={handleCancel} sx={{ mb: 2 }}>
        Back to Portfolio
      </Button>

      <Paper elevation={3} sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
        <Typography
          variant="body1"
          sx={{
            color: 'text.secondary',
            marginBottom: '16px',
          }}
        >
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

          <Box sx={{ mb: 4 }}>
            {skills.map((category, categoryIndex) => (
              <Box key={categoryIndex} sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  {category.category}
                </Typography>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  {category.skills.map((skill, skillIndex) => (
                    <Chip
                      key={skillIndex}
                      label={skill}
                      onDelete={() => handleDeleteSkill(categoryIndex, skillIndex)}
                      deleteIcon={<CloseIcon />}
                    />
                  ))}
                  {category.skills.length === 0 && (
                    <Typography
                      variant="body2"
                      sx={{
                        color: 'text.secondary',
                      }}
                    >
                      No skills added yet
                    </Typography>
                  )}
                </Box>
              </Box>
            ))}

            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'stretch', sm: 'center' },
                gap: 2,
                mt: 3,
              }}
            >
              <TextField
                select
                label="Category"
                value={selectedCategoryIndex}
                onChange={handleNewCategoryChange}
                variant="outlined"
                size="small"
                sx={{ width: { xs: '100%', sm: 200 } }}
                slotProps={{
                  select: {
                    native: true,
                  },
                }}
              >
                {skills.map((category, index) => (
                  <option key={index} value={index}>
                    {category.category}
                  </option>
                ))}
              </TextField>

              <TextField
                label="New Skill"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                variant="outlined"
                size="small"
                sx={{ flexGrow: 1 }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
              />

              <Button
                variant="outlined"
                onClick={handleAddSkill}
                disabled={!newSkill.trim()}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                Add
              </Button>
            </Box>

            <Button
              variant="text"
              startIcon={<AddIcon />}
              onClick={handleAddCategory}
              sx={{ mt: 2 }}
            >
              Add New Category
            </Button>
          </Box>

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
            <Button variant="outlined" onClick={handleCancel} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" color="primary" disabled={loading}>
              {loading ? <CircularProgress size={24} /> : 'Create Portfolio'}
            </Button>
          </Box>
        </Box>
      </Paper>

      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
          mt: 2,
          textAlign: 'center',
        }}
      >
        You'll be able to add work experience, education, and other details after creating your
        portfolio.
      </Typography>
    </Box>
  );
};

export default PortfolioCreatePage;
