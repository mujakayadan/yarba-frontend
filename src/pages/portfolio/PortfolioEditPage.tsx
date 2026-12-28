import {
  AutoAwesome as AutoAwesomeIcon,
  FactCheckOutlined as FactCheckIcon,
  GitHub as GitHubIcon,
  School as SchoolIcon,
} from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EditPageActionBar } from '../../components/common/EditPageActionBar';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { BulletAuditDialog } from '../../components/portfolio/BulletAuditDialog';
import { GitHubImportDialog } from '../../components/portfolio/GitHubImportDialog';
import { SectionsEditor } from '../../components/sections/SectionsEditor';
import { useToast } from '../../contexts/ToastContext';
import { useUpdatePortfolioSections, useUserPortfolio } from '../../hooks/usePortfolio';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  type GitHubImportCandidate,
  generatePortfolioSkills,
} from '../../services/portfolioService';
import {
  createEmptyEntry,
  createEmptySection,
  normalizeClientSections,
  type PortfolioSection,
  type SectionEntry,
} from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const normalizeComparableUrl = (url?: string | null): string =>
  (url ?? '').trim().replace(/\/+$/, '').toLowerCase();

const normalizeComparableTitle = (title?: string | null): string =>
  (title ?? '').trim().toLowerCase();

export const applyPolishedEntryBullets = (
  sections: PortfolioSection[],
  sectionId: string,
  entryIndex: number,
  polishedBullets: string[]
): PortfolioSection[] =>
  normalizeClientSections(
    sections.map((section) => {
      if (section.id !== sectionId) {
        return section;
      }
      return {
        ...section,
        entries: section.entries.map((entry, idx) =>
          idx === entryIndex ? { ...entry, bullets: [...polishedBullets] } : entry
        ),
      };
    })
  );

export const mergeGitHubCandidatesIntoSections = (
  sections: PortfolioSection[],
  candidates: GitHubImportCandidate[]
): { sections: PortfolioSection[]; createdCount: number; updatedCount: number } => {
  if (candidates.length === 0) {
    return { sections, createdCount: 0, updatedCount: 0 };
  }

  let createdCount = 0;
  let updatedCount = 0;

  const targetIdx = sections.findIndex(
    (section) => normalizeComparableTitle(section.title) === 'projects'
  );

  const nextSections = [...sections];
  const targetSection: PortfolioSection =
    targetIdx >= 0
      ? {
          ...nextSections[targetIdx],
          enabled: true,
          entries: [...(nextSections[targetIdx].entries ?? [])],
        }
      : {
          ...createEmptySection('Projects', 'bullets', nextSections.length),
          entries: [],
        };

  for (const candidate of candidates) {
    const candidateKey = candidate.source_key.trim().toLowerCase();
    const candidateUrl = normalizeComparableUrl(candidate.url);
    const candidateTitle = normalizeComparableTitle(candidate.title);

    // 1. Prioritize exact source_key match across all entries.
    let existingIdx = candidateKey
      ? targetSection.entries.findIndex(
          (entry) => (entry.source_key ?? '').trim().toLowerCase() === candidateKey
        )
      : -1;

    // 2. Fallback to normalized URL only when source_keys do not conflict.
    if (existingIdx < 0 && candidateUrl) {
      existingIdx = targetSection.entries.findIndex((entry) => {
        const entryKey = (entry.source_key ?? '').trim().toLowerCase();
        if (candidateKey && entryKey && entryKey !== candidateKey) {
          return false;
        }
        return normalizeComparableUrl(entry.url) === candidateUrl;
      });
    }

    // 3. Fallback to normalized title only when neither source_key nor URL conflicts.
    if (existingIdx < 0 && candidateTitle) {
      existingIdx = targetSection.entries.findIndex((entry) => {
        const entryKey = (entry.source_key ?? '').trim().toLowerCase();
        if (candidateKey && entryKey && entryKey !== candidateKey) {
          return false;
        }
        const entryUrl = normalizeComparableUrl(entry.url);
        if (candidateUrl && entryUrl && entryUrl !== candidateUrl) {
          return false;
        }
        return normalizeComparableTitle(entry.title) === candidateTitle;
      });
    }

    const mergedEntry: SectionEntry = {
      ...(existingIdx >= 0 ? targetSection.entries[existingIdx] : createEmptyEntry()),
      title: candidate.title,
      subtitle: candidate.subtitle,
      period: candidate.period,
      url: candidate.url,
      source_key: candidate.source_key,
      meta: candidate.meta,
      description: candidate.description,
      bullets: [...candidate.bullets],
    };

    if (existingIdx >= 0) {
      targetSection.entries[existingIdx] = mergedEntry;
      updatedCount += 1;
    } else {
      targetSection.entries.push(mergedEntry);
      createdCount += 1;
    }
  }

  if (targetIdx >= 0) {
    nextSections[targetIdx] = targetSection;
  } else {
    nextSections.push(targetSection);
  }

  return {
    sections: normalizeClientSections(nextSections),
    createdCount,
    updatedCount,
  };
};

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
  const profileQuery = useUserProfile();
  const portfolio = portfolioQuery.data;
  const updateMutation = useUpdatePortfolioSections(portfolio?._id);

  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [generatingSkills, setGeneratingSkills] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [githubImportOpen, setGithubImportOpen] = useState(false);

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

  const handleApplyPolishedBullets = (
    sectionId: string,
    entryIndex: number,
    polishedBullets: string[]
  ) => {
    setSections((prev) => applyPolishedEntryBullets(prev, sectionId, entryIndex, polishedBullets));
    showSuccess('Polished bullets applied to editor. Review and click Save Changes.');
  };

  const handleImportGitHubCandidates = (candidates: GitHubImportCandidate[]) => {
    const result = mergeGitHubCandidatesIntoSections(sections, candidates);
    setSections(result.sections);
    const parts: string[] = [];
    if (result.createdCount > 0) {
      parts.push(`added ${result.createdCount}`);
    }
    if (result.updatedCount > 0) {
      parts.push(`updated ${result.updatedCount}`);
    }
    showSuccess(
      `GitHub import ${parts.join(' and ')} project${candidates.length === 1 ? '' : 's'}. Review and click Save Changes.`
    );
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
              startIcon={<FactCheckIcon />}
              onClick={() => setAuditOpen(true)}
              disabled={updateMutation.isPending || sections.length === 0}
            >
              Audit Bullets
            </Button>
            <Button
              variant="outlined"
              startIcon={<GitHubIcon />}
              onClick={() => setGithubImportOpen(true)}
              disabled={updateMutation.isPending}
            >
              Import from GitHub
            </Button>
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

      <BulletAuditDialog
        open={auditOpen}
        onClose={() => setAuditOpen(false)}
        sections={sections}
        onApplyPolishedBullets={handleApplyPolishedBullets}
      />

      <GitHubImportDialog
        open={githubImportOpen}
        onClose={() => setGithubImportOpen(false)}
        defaultGithub={profileQuery.data?.personal_information?.github ?? ''}
        onImportSelected={handleImportGitHubCandidates}
      />
    </Box>
  );
};

export default PortfolioEditPage;
