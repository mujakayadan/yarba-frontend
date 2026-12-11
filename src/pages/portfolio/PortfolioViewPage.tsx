import {
  Add as AddIcon,
  AutoAwesome as AutoAwesomeIcon,
  Edit as EditIcon,
  School as SchoolIcon,
  UploadFile as UploadFileIcon,
} from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import type React from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { SectionsView } from '../../components/sections/SectionsView';
import { useToast } from '../../contexts/ToastContext';
import { usePortfolioById, useUserPortfolio } from '../../hooks/usePortfolio';
import { portfolioKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import { generatePortfolioSkills } from '../../services/portfolioService';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const PortfolioViewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [generatingSkills, setGeneratingSkills] = useState(false);

  const portfolioByIdQuery = usePortfolioById(id);
  const userPortfolioQuery = useUserPortfolio();

  const activeQuery = id ? portfolioByIdQuery : userPortfolioQuery;
  const isMissingUserPortfolio =
    !id &&
    activeQuery.isError &&
    isAxiosError(activeQuery.error) &&
    activeQuery.error.response?.status === 404;
  const portfolio = isMissingUserPortfolio ? undefined : activeQuery.data;
  const loading = activeQuery.isLoading;
  const error =
    activeQuery.isError && !isMissingUserPortfolio
      ? 'Failed to load portfolio. Please try again later.'
      : null;

  const handleGenerateSkills = async () => {
    setGeneratingSkills(true);
    try {
      const result = await generatePortfolioSkills({ apply: true });
      await queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
      const groupCount = result.section.groups?.length ?? 0;
      const skillCount = (result.section.groups ?? []).reduce(
        (sum, group) => sum + (group.tags?.length ?? 0),
        0
      );
      showSuccess(
        `Generated ${skillCount} skills across ${groupCount} categories from your portfolio.`
      );
    } catch (err: unknown) {
      showError(extractApiErrorMessage(err, 'Failed to generate skills from portfolio.'));
    } finally {
      setGeneratingSkills(false);
    }
  };

  if (loading) {
    return <PageLoadingState />;
  }

  if (error) {
    return <PageErrorState title="Portfolio" message={error} />;
  }

  if (!portfolio) {
    return (
      <Box sx={{ width: '100%', pb: 4 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3.5, md: 4 } }}>
          <Typography variant="h4" gutterBottom>
            Portfolio
          </Typography>

          <Alert severity="info" sx={{ mb: 3 }}>
            You don&apos;t have a portfolio yet. Import your resume, CV, or transcript, or build
            custom sections from scratch.
          </Alert>

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              gap: 1.5,
              flexWrap: 'wrap',
              py: 2,
            }}
          >
            <PagePrimaryButton
              size="large"
              startIcon={<UploadFileIcon />}
              onClick={() => navigate('/portfolio/import')}
            >
              Import from Resume / CV
            </PagePrimaryButton>
            <Button
              variant="outlined"
              size="large"
              startIcon={<SchoolIcon />}
              onClick={() => navigate('/portfolio/transcript')}
            >
              Import Transcript
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<AddIcon />}
              onClick={() => navigate('/portfolio/create')}
            >
              Create Manually
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      <ViewPageHeader
        title="Portfolio"
        secondaryAction={
          <>
            <Button
              variant="outlined"
              startIcon={
                generatingSkills ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <AutoAwesomeIcon />
                )
              }
              onClick={() => void handleGenerateSkills()}
              disabled={generatingSkills || (portfolio.sections ?? []).length === 0}
            >
              {generatingSkills ? 'Generating Skills...' : 'Generate Skills'}
            </Button>
            <Button
              variant="outlined"
              startIcon={<SchoolIcon />}
              onClick={() => navigate('/portfolio/transcript')}
            >
              Import Transcript
            </Button>
            <Button
              variant="outlined"
              startIcon={<UploadFileIcon />}
              onClick={() => navigate('/portfolio/import')}
            >
              Import Docs
            </Button>
          </>
        }
        action={
          <PagePrimaryButton startIcon={<EditIcon />} onClick={() => navigate('/portfolio/edit')}>
            Edit Portfolio
          </PagePrimaryButton>
        }
      />

      <SectionsView
        sections={portfolio.sections ?? []}
        showDisabled
        emptyMessage="Your portfolio has no sections yet. Click Edit Portfolio or Import Docs to add sections."
      />
    </Box>
  );
};

export default PortfolioViewPage;
