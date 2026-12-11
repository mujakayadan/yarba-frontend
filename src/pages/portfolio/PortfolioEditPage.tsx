import { AutoAwesome as AutoAwesomeIcon, School as SchoolIcon } from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EditPageActionBar } from '../../components/common/EditPageActionBar';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { SectionsEditor } from '../../components/sections/SectionsEditor';
import { useToast } from '../../contexts/ToastContext';
import { useUpdatePortfolioSections, useUserPortfolio } from '../../hooks/usePortfolio';
import { generatePortfolioSkills } from '../../services/portfolioService';
import { normalizeClientSections, type PortfolioSection } from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const upsertGeneratedSkillsSection = (
  sections: PortfolioSection[],
  generated: PortfolioSection
): PortfolioSection[] => {
  let replaced = false;
  const next = sections.map((section) => {
    if (!replaced && section.layout === 'grouped_tags') {
      replaced = true;
      return {
        ...section,
        title: section.title.trim() || generated.title,
        groups: generated.groups ?? [],
        enabled: true,
      };
    }
    return section;
  });
  if (!replaced) {
    next.push(generated);
  }
  return normalizeClientSections(next);
};

const PortfolioEditPage: React.FC = () => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const portfolioQuery = useUserPortfolio();
  const portfolio = portfolioQuery.data;
  const updateMutation = useUpdatePortfolioSections(portfolio?._id);

  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [generatingSkills, setGeneratingSkills] = useState(false);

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

  const handleGenerateSkills = async () => {
    setSaveError(null);
    setGeneratingSkills(true);
    try {
      const result = await generatePortfolioSkills({
        sections: normalizeClientSections(sections),
        apply: false,
      });
      setSections((prev) => upsertGeneratedSkillsSection(prev, result.section));
      const groupCount = result.section.groups?.length ?? 0;
      const skillCount = (result.section.groups ?? []).reduce(
        (sum, group) => sum + (group.tags?.length ?? 0),
        0
      );
      showSuccess(
        `Generated ${skillCount} skills across ${groupCount} categories. Review and click Save Changes.`
      );
    } catch (err: unknown) {
      const message = extractApiErrorMessage(err, 'Failed to generate skills from portfolio.');
      setSaveError(message);
      showError(message);
    } finally {
      setGeneratingSkills(false);
    }
  };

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
    <Box sx={{ width: '100%', pb: 4 }}>
      <Typography component="h1" variant="h3" sx={{ mb: 2 }}>
        Edit Portfolio
      </Typography>
      <EditPageActionBar
        backLabel="Back to Portfolio"
        onBack={() => navigate('/portfolio')}
        onSave={handleSave}
        saving={updateMutation.isPending}
        secondaryActions={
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
              disabled={generatingSkills || updateMutation.isPending || sections.length === 0}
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
          </>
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
