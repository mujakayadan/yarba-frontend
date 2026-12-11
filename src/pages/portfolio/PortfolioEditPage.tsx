import { School as SchoolIcon } from '@mui/icons-material';
import { Alert, Box, Button, Typography } from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EditPageActionBar } from '../../components/common/EditPageActionBar';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { SectionsEditor } from '../../components/sections/SectionsEditor';
import { useToast } from '../../contexts/ToastContext';
import { useUpdatePortfolioSections, useUserPortfolio } from '../../hooks/usePortfolio';
import { normalizeClientSections, type PortfolioSection } from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const PortfolioEditPage: React.FC = () => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const portfolioQuery = useUserPortfolio();
  const portfolio = portfolioQuery.data;
  const updateMutation = useUpdatePortfolioSections(portfolio?._id);

  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (portfolio && !initialized) {
      setSections(normalizeClientSections(portfolio.sections ?? []));
      setInitialized(true);
    }
  }, [portfolio, initialized]);

  if (portfolioQuery.isLoading) {
    return <PageLoadingState />;
  }

  if (portfolioQuery.isError && !portfolio) {
    return (
      <PageErrorState
        title="Edit Portfolio"
        message={extractApiErrorMessage(portfolioQuery.error, 'Failed to load portfolio.')}
        backLabel="Back to Portfolio"
        onBack={() => navigate('/portfolio')}
      />
    );
  }

  if (!portfolio) {
    return (
      <PageErrorState
        title="Edit Portfolio"
        message="Portfolio not found. Create or import a portfolio first."
        backLabel="Back to Portfolio"
        onBack={() => navigate('/portfolio')}
      />
    );
  }

  const handleSave = async () => {
    setSaveError(null);
    try {
      await updateMutation.mutateAsync(normalizeClientSections(sections));
      showSuccess('Portfolio saved');
      navigate('/portfolio');
    } catch (err: unknown) {
      const message = extractApiErrorMessage(err, 'Failed to save portfolio sections.');
      setSaveError(message);
      showError(message);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 1080,
        mx: 'auto',
        px: { xs: 2.5, sm: 3 },
        pt: { xs: 2, sm: 3 },
        pb: { xs: 4, sm: 5 },
      }}
    >
      <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
        Edit Portfolio
      </Typography>
      <EditPageActionBar
        backLabel="Back to Portfolio"
        onBack={() => navigate('/portfolio')}
        onSave={handleSave}
        saving={updateMutation.isPending}
        secondaryActions={
          <Button
            variant="outlined"
            startIcon={<SchoolIcon />}
            onClick={() => navigate('/portfolio/transcript')}
          >
            Import Transcript
          </Button>
        }
      />

      {saveError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {saveError}
        </Alert>
      )}

      <SectionsEditor sections={sections} onChange={setSections} />
    </Box>
  );
};

export default PortfolioEditPage;
