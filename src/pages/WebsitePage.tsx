import { Delete as DeleteIcon, OpenInNew, Refresh } from '@mui/icons-material';
import {
  Alert,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { PagePrimaryButton } from '../components/common/PagePrimaryButton';
import { PageLoadingState } from '../components/common/PageState';
import { ViewPageHeader } from '../components/common/ViewPageHeader';
import WebsiteManagementPanel, {
  type WebsiteConfirmAction,
  type WebsiteManageSection,
} from '../components/website/WebsiteManagementPanel';
import WebsiteSetupPanel from '../components/website/WebsiteSetupPanel';
import { WEBSITE_THEMES } from '../components/website/WebsiteThemeSelector';
import { SUPPORT_EMAIL } from '../constants/contact';
import { usePortfolioWebsite } from '../hooks/useWebsite';
import { websiteKeys } from '../lib/queryKeys';
import { queryClient } from '../providers/QueryProvider';
import {
  checkSubdomainAvailability,
  createPortfolioWebsite,
  deletePortfolioWebsite,
  deployPortfolioWebsite,
} from '../services/websiteService';
import { defaultWebsiteColors } from '../theme/tokens';
import type { PortfolioWebsiteConfig, PortfolioWebsiteResponse } from '../types/models';
import { extractApiErrorMessage } from '../utils/apiErrors';
import { safeExternalHref } from '../utils/openUrl';

const DEFAULT_CONFIG: PortfolioWebsiteConfig = {
  theme: 'modern',
  primary_color: defaultWebsiteColors.primary_color,
  secondary_color: defaultWebsiteColors.secondary_color,
  social_media_enabled: true,
  enabled_sections: ['about', 'experience', 'education', 'skills', 'projects', 'contact'],
  section_order: ['about', 'experience', 'education', 'skills', 'projects', 'contact'],
  contact_form_enabled: true,
  chatbot_enabled: false,
};

const WEBSITE_ACTION_ERROR = `Something went wrong. Please try again. If the problem persists, contact ${SUPPORT_EMAIL}.`;

const WebsitePage: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedTheme, setSelectedTheme] = useState<string>(WEBSITE_THEMES[0].value);
  const [manageSection, setManageSection] = useState<WebsiteManageSection>('overview');
  const [subdomain, setSubdomain] = useState<string>('');
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null);
  const [subdomainError, setSubdomainError] = useState<string | null>(null);
  const [publishingPolicyConfirmed, setPublishingPolicyConfirmed] = useState(false);
  const [suggestedSubdomains, setSuggestedSubdomains] = useState<string[]>([]);
  const [isCheckingSubdomain, setIsCheckingSubdomain] = useState<boolean>(false);
  const {
    data: website,
    isLoading: websiteQueryLoading,
    error: websiteQueryError,
  } = usePortfolioWebsite();
  const [actionLoading, setActionLoading] = useState(false);
  const isLoading = websiteQueryLoading || actionLoading;
  const hasWebsite = Boolean(website);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<WebsiteConfirmAction | null>(null);

  const setWebsite = useCallback((value: PortfolioWebsiteResponse | null) => {
    queryClient.setQueryData(websiteKeys.portfolio(), value);
  }, []);

  useEffect(() => {
    if (websiteQueryError) {
      setError(WEBSITE_ACTION_ERROR);
    }
  }, [websiteQueryError]);

  useEffect(() => {
    if (hasWebsite) {
      return;
    }

    if (!subdomain) {
      setSubdomainAvailable(null);
      setSubdomainError(null);
      setSuggestedSubdomains([]);
      setIsCheckingSubdomain(false);
      return;
    }

    if (subdomain.length < 3) {
      setSubdomainAvailable(null);
      setSubdomainError('Subdomain must be at least 3 characters long.');
      setSuggestedSubdomains([]);
      setIsCheckingSubdomain(false);
      return;
    }

    let ignoreResult = false;
    setIsCheckingSubdomain(true);
    setSubdomainError(null);

    const timeout = setTimeout(async () => {
      try {
        const response = await checkSubdomainAvailability(subdomain);
        if (ignoreResult) {
          return;
        }

        setSubdomainAvailable(response.available);
        if (!response.available) {
          setSubdomainError('This subdomain is not available.');
          setSuggestedSubdomains(response.suggested_alternatives || []);
        } else {
          setSuggestedSubdomains([]);
        }
      } catch (err: unknown) {
        if (ignoreResult) {
          return;
        }

        setSubdomainAvailable(null);
        setSubdomainError(extractApiErrorMessage(err, 'Unable to check this address.'));
        setSuggestedSubdomains([]);
      } finally {
        if (!ignoreResult) {
          setIsCheckingSubdomain(false);
        }
      }
    }, 500);

    return () => {
      ignoreResult = true;
      clearTimeout(timeout);
    };
  }, [hasWebsite, subdomain]);

  const handleSubdomainChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newSubdomain = event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setSubdomain(newSubdomain);
  };

  const handleCreateAndDeploy = async () => {
    if (!subdomain || !subdomainAvailable) {
      setError('Please enter a valid and available subdomain.');
      return;
    }
    if (!publishingPolicyConfirmed) {
      setError('Confirm the publishing policy before making this website public.');
      return;
    }
    setActionLoading(true);
    setError(null);
    try {
      const config: PortfolioWebsiteConfig = { ...DEFAULT_CONFIG, theme: selectedTheme };
      const newWebsite = await createPortfolioWebsite(config, subdomain);
      setWebsite(newWebsite);
      setPublishingPolicyConfirmed(false);
      setActiveStep(2);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, WEBSITE_ACTION_ERROR));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRedeploy = async () => {
    if (!website) return;

    setActionLoading(true);
    setError(null);
    try {
      const updatedWebsite = await deployPortfolioWebsite(true, true);
      setWebsite(updatedWebsite);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, WEBSITE_ACTION_ERROR));
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  const handleDelete = async () => {
    if (!website) return;

    setActionLoading(true);
    setError(null);
    try {
      await deletePortfolioWebsite();
      setWebsite(null);
      setActiveStep(0);
      setSubdomain('');
      setSelectedTheme(WEBSITE_THEMES[0].value);
      setSubdomainAvailable(null);
      setSubdomainError(null);
      setPublishingPolicyConfirmed(false);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, WEBSITE_ACTION_ERROR));
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  const handleConfirmAction = async () => {
    if (confirmAction === 'redeploy') {
      await handleRedeploy();
      return;
    }

    if (confirmAction === 'delete') {
      await handleDelete();
    }
  };

  const handleConfirmCancel = () => {
    if (actionLoading) {
      return;
    }
    setConfirmAction(null);
  };

  const websiteSubdomain = website?.subdomain;
  const websiteTheme = website?.config.theme;

  useEffect(() => {
    if (!websiteSubdomain || !websiteTheme) {
      return;
    }

    setActiveStep(2);
    setSelectedTheme(websiteTheme);
    setSubdomain(websiteSubdomain);
  }, [websiteSubdomain, websiteTheme]);

  const deploymentStatus = website?.deployment_status.status;

  const handleSuggestedSubdomain = (suggestion: string) => {
    setSubdomain(suggestion);
  };

  if (isLoading && !website && activeStep === 0) {
    return (
      <Container maxWidth="lg" sx={{ mt: { xs: 2, md: 4 }, mb: 4, px: { xs: 2.5, sm: 3 } }}>
        <PageLoadingState label="Loading your portfolio website…" />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: { xs: 2, md: 4 }, mb: 4, px: { xs: 2.5, sm: 3 } }}>
      <ViewPageHeader
        title="Portfolio website"
        description={
          website
            ? 'Manage your live portfolio, AI chatbot, and visitor conversations.'
            : 'Publish a professional website from your Yarba portfolio in two quick steps.'
        }
        action={
          safeExternalHref(website?.website_url) && deploymentStatus === 'success' ? (
            <PagePrimaryButton
              component="a"
              href={safeExternalHref(website?.website_url)}
              target="_blank"
              rel="noopener noreferrer"
              endIcon={<OpenInNew />}
            >
              Open website
            </PagePrimaryButton>
          ) : undefined
        }
      />

      {!website ? (
        <WebsiteSetupPanel
          activeStep={activeStep}
          selectedTheme={selectedTheme}
          subdomain={subdomain}
          subdomainAvailable={subdomainAvailable}
          subdomainError={subdomainError}
          suggestedSubdomains={suggestedSubdomains}
          isCheckingSubdomain={isCheckingSubdomain}
          isLoading={isLoading}
          error={error}
          policyConfirmed={publishingPolicyConfirmed}
          onThemeChange={setSelectedTheme}
          onSubdomainChange={handleSubdomainChange}
          onSuggestedSubdomain={handleSuggestedSubdomain}
          onStepChange={setActiveStep}
          onPolicyConfirmedChange={setPublishingPolicyConfirmed}
          onPublish={handleCreateAndDeploy}
        />
      ) : (
        <>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}
          <WebsiteManagementPanel
            website={website}
            section={manageSection}
            isLoading={isLoading}
            actionLoading={actionLoading}
            onSectionChange={setManageSection}
            onConfirmAction={setConfirmAction}
            onWebsiteUpdated={(updated) => {
              setWebsite(updated);
            }}
            onDeploymentStarted={() => {
              void queryClient.invalidateQueries({ queryKey: websiteKeys.portfolio() });
            }}
          />
        </>
      )}
      <Dialog
        open={confirmAction !== null}
        onClose={handleConfirmCancel}
        maxWidth="sm"
        fullWidth
        aria-labelledby="website-confirm-dialog-title"
      >
        <DialogTitle id="website-confirm-dialog-title">
          {confirmAction === 'redeploy' ? 'Redeploy website?' : 'Delete website?'}
        </DialogTitle>
        <DialogContent>
          {confirmAction === 'redeploy' ? (
            <>
              <DialogContentText sx={{ mb: 2 }}>
                This will delete all existing files and regenerate your website from scratch. Your
                subdomain and live URL will stay the same.
              </DialogContentText>
              <Alert severity="warning">
                Redeploy can take a few minutes. The site may be briefly unavailable while it
                rebuilds.
              </Alert>
            </>
          ) : (
            <DialogContentText>
              Are you sure you want to delete your portfolio website? This action cannot be undone
              and will remove your live site.
            </DialogContentText>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleConfirmCancel} disabled={actionLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmAction}
            variant="contained"
            color={confirmAction === 'delete' ? 'error' : 'primary'}
            disabled={actionLoading}
            startIcon={
              actionLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : confirmAction === 'redeploy' ? (
                <Refresh />
              ) : (
                <DeleteIcon />
              )
            }
          >
            {actionLoading
              ? confirmAction === 'redeploy'
                ? 'Redeploying...'
                : 'Deleting...'
              : confirmAction === 'redeploy'
                ? 'Redeploy'
                : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default WebsitePage;
