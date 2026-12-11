import {
  Add as AddIcon,
  Edit as EditIcon,
  School as SchoolIcon,
  UploadFile as UploadFileIcon,
} from '@mui/icons-material';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import type React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { SectionsView } from '../../components/sections/SectionsView';
import { usePortfolioById, useUserPortfolio } from '../../hooks/usePortfolio';

const PortfolioViewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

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

  if (loading) {
    return <PageLoadingState />;
  }

  if (error) {
    return <PageErrorState title="Portfolio" message={error} />;
  }

  if (!portfolio) {
    return (
      <Box sx={{ p: 3, px: { xs: 2.5, sm: 3 } }}>
        <Paper elevation={3} sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
          <Typography variant="h5" gutterBottom>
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
    <Box
      sx={{
        width: '100%',
        maxWidth: 1080,
        mx: 'auto',
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 3, sm: 4 },
      }}
    >
      <ViewPageHeader
        title="Portfolio"
        secondaryAction={
          <>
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
