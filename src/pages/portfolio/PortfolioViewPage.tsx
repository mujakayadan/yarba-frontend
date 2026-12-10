import {
  Add as AddIcon,
  Edit as EditIcon,
  School as SchoolIcon,
  UploadFile as UploadFileIcon,
} from '@mui/icons-material';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import type React from 'react';
import { Suspense, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { IconTabBar } from '../../components/common/IconTabBar';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { TAB_PANEL_MIN_HEIGHT, TabPanelFallback } from '../../components/common/TabPanel';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { PORTFOLIO_VIEW_TABS } from '../../components/portfolio/view/portfolioViewTabs';
import { useDeferredTabs } from '../../hooks/useDeferredTabs';
import { usePortfolioById, useUserPortfolio } from '../../hooks/usePortfolio';
import type { ViewPortfolio } from '../../types/portfolioView';
import { getPortfolioViewSortedData } from '../../utils/portfolioViewSorted';
import { parseTabIndex, tabSearchParam } from '../../utils/tabUrl';

const PortfolioViewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = parseTabIndex(searchParams.get('tab'), PORTFOLIO_VIEW_TABS.length - 1);
  const { tabValue, renderedTab, isTabPending, handleTabChange } = useDeferredTabs(initialTab);

  const portfolioByIdQuery = usePortfolioById(id);
  const userPortfolioQuery = useUserPortfolio();

  const activeQuery = id ? portfolioByIdQuery : userPortfolioQuery;
  const isMissingUserPortfolio =
    !id &&
    activeQuery.isError &&
    isAxiosError(activeQuery.error) &&
    activeQuery.error.response?.status === 404;
  const portfolio = isMissingUserPortfolio
    ? undefined
    : (activeQuery.data as ViewPortfolio | undefined);
  const loading = activeQuery.isLoading;
  const error =
    activeQuery.isError && !isMissingUserPortfolio
      ? 'Failed to load portfolio. Please try again later.'
      : null;

  const sorted = useMemo(
    () => (portfolio ? getPortfolioViewSortedData(portfolio) : null),
    [portfolio]
  );

  const handleEditClick = () => {
    navigate(`/portfolio/edit${tabSearchParam(tabValue)}`);
  };

  const handleCreateClick = () => {
    navigate('/portfolio/create');
  };

  const ActiveTab = PORTFOLIO_VIEW_TABS[renderedTab]?.Tab;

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
            You don&apos;t have a portfolio yet. Creating a portfolio is essential for organizing
            your professional information and generating targeted resumes and cover letters.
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
              onClick={handleCreateClick}
            >
              Create Manually
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', px: { xs: 2.5, sm: 3 }, pt: { xs: 2, sm: 3 }, pb: { xs: 3, sm: 4 } }}>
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
          <PagePrimaryButton startIcon={<EditIcon />} onClick={handleEditClick}>
            Edit Portfolio
          </PagePrimaryButton>
        }
      />

      <Paper elevation={1} sx={{ mb: 4 }}>
        <IconTabBar
          tabValue={tabValue}
          onChange={handleTabChange}
          tabs={PORTFOLIO_VIEW_TABS}
          idPrefix="portfolio"
          ariaLabel="portfolio tabs"
        />

        <div
          role="tabpanel"
          id={`portfolio-tabpanel-${renderedTab}`}
          aria-labelledby={`portfolio-tab-${renderedTab}`}
          aria-busy={isTabPending}
        >
          <Box
            sx={{
              p: { xs: 2, sm: 3 },
              minHeight: TAB_PANEL_MIN_HEIGHT,
              opacity: isTabPending ? 0.6 : 1,
              transition: 'opacity 150ms',
            }}
          >
            {ActiveTab && sorted && (
              <Suspense fallback={<TabPanelFallback />}>
                <ActiveTab portfolio={portfolio} sorted={sorted} />
              </Suspense>
            )}
          </Box>
        </div>
      </Paper>
    </Box>
  );
};

export default PortfolioViewPage;
