import { ArrowBack as ArrowBackIcon, UploadFile as UploadFileIcon } from '@mui/icons-material';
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
import Grid from '@mui/material/Grid';
import { isAxiosError } from 'axios';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageErrorState, PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { DocumentUploadDropzone } from '../../components/portfolio/DocumentUploadDropzone';
import { PortfolioDocumentTips } from '../../components/portfolio/PortfolioDocumentTips';
import { PortfolioImportReview } from '../../components/portfolio/PortfolioImportReview';
import { useToast } from '../../contexts/ToastContext';
import { useUserPortfolio } from '../../hooks/usePortfolio';
import { useUserProfile } from '../../hooks/useUserProfile';
import { portfolioKeys, profileKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  createPortfolioFromParsedData,
  parsePortfolioDocuments,
  updatePortfolioSections,
} from '../../services/portfolioService';
import { updatePersonalInformation } from '../../services/profileService';
import {
  type ExtractedPersonalInfo,
  normalizeClientSections,
  type ParsedPortfolioData,
} from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const PERSONAL_FIELDS: Array<{ key: keyof ExtractedPersonalInfo; label: string }> = [
  { key: 'full_name', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'address', label: 'Address / Location' },
  { key: 'linkedin', label: 'LinkedIn URL' },
  { key: 'github', label: 'GitHub URL' },
  { key: 'website', label: 'Website URL' },
];

const PortfolioImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { showError } = useToast();
  const portfolioQuery = useUserPortfolio();
  const profileQuery = useUserProfile();

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ParsedPortfolioData | null>(null);
  const [personalInfo, setPersonalInfo] = useState<ExtractedPersonalInfo>({});

  const isMissingPortfolio =
    portfolioQuery.isError &&
    isAxiosError(portfolioQuery.error) &&
    portfolioQuery.error.response?.status === 404;

  const existingPortfolio = isMissingPortfolio ? undefined : portfolioQuery.data;

  if (portfolioQuery.isLoading) {
    return <PageLoadingState />;
  }

  if (portfolioQuery.isError && !isMissingPortfolio) {
    return (
      <PageErrorState
        message="Unable to load your existing portfolio. Please reload before importing so we don't overwrite existing data."
        backLabel="Back to Portfolio"
        onBack={() => navigate('/portfolio')}
      />
    );
  }

  const handleParse = async () => {
    if (selectedFiles.length === 0) return;
    setParsing(true);
    setError(null);
    try {
      const data = await parsePortfolioDocuments(selectedFiles);
      const existingPersonal = profileQuery.data?.personal_information;
      const extracted = data.personal_information ?? {};
      setPersonalInfo({
        full_name: extracted.full_name || existingPersonal?.full_name || '',
        email: extracted.email || existingPersonal?.email || '',
        phone: extracted.phone || existingPersonal?.phone || '',
        address: extracted.address || existingPersonal?.address || '',
        linkedin: extracted.linkedin || existingPersonal?.linkedin || '',
        github: extracted.github || existingPersonal?.github || '',
        website: extracted.website || existingPersonal?.website || '',
      });
      setParsedData({
        sections: normalizeClientSections(data.sections ?? []),
        personal_information: data.personal_information ?? null,
      });
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, 'Failed to parse documents. Please try again.');
      setError(msg);
      showError(msg);
    } finally {
      setParsing(false);
    }
  };

  const handlePersonalChange = (key: keyof ExtractedPersonalInfo, value: string) => {
    setPersonalInfo((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = async () => {
    if (!parsedData) return;
    setSaving(true);
    setError(null);
    try {
      const fullName = (
        personalInfo.full_name ||
        profileQuery.data?.personal_information?.full_name ||
        ''
      ).trim();
      const email = (
        personalInfo.email ||
        profileQuery.data?.personal_information?.email ||
        ''
      ).trim();
      const hasAnyPersonal = PERSONAL_FIELDS.some(({ key }) =>
        Boolean((personalInfo[key] ?? '').trim())
      );
      if (hasAnyPersonal && fullName && email) {
        await updatePersonalInformation({
          full_name: fullName,
          email,
          ...((personalInfo.phone ?? '').trim()
            ? { phone: (personalInfo.phone ?? '').trim() }
            : {}),
          ...((personalInfo.address ?? '').trim()
            ? { address: (personalInfo.address ?? '').trim() }
            : {}),
          ...((personalInfo.linkedin ?? '').trim()
            ? { linkedin: (personalInfo.linkedin ?? '').trim() }
            : {}),
          ...((personalInfo.github ?? '').trim()
            ? { github: (personalInfo.github ?? '').trim() }
            : {}),
          ...((personalInfo.website ?? '').trim()
            ? { website: (personalInfo.website ?? '').trim() }
            : {}),
        });
      }

      if (existingPortfolio?._id) {
        await updatePortfolioSections(existingPortfolio._id, parsedData.sections);
      } else {
        await createPortfolioFromParsedData({
          sections: parsedData.sections,
          ...(profileQuery.data?._id ? { profile_id: profileQuery.data._id } : {}),
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: portfolioKeys.all }),
        queryClient.invalidateQueries({ queryKey: profileKeys.all }),
      ]);
      navigate('/portfolio');
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, 'Failed to save imported portfolio.');
      setError(msg);
      showError(msg);
      setSaving(false);
    }
  };

  return (
    <Box sx={{ width: '100%', pb: 5 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/portfolio')} sx={{ mb: 1.5 }}>
        Back to Portfolio
      </Button>

      <ViewPageHeader
        title="Import Portfolio Documents"
        description="Upload one or more PDF or DOCX documents (resume, CV, project sheets, or transcripts). Yarba extracts your contact details and discovers your sections automatically."
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
        <PortfolioDocumentTips />
        <DocumentUploadDropzone
          files={selectedFiles}
          onFilesChange={setSelectedFiles}
          onValidationError={setError}
          disabled={parsing || saving}
        />

        <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
          <PagePrimaryButton
            startIcon={
              parsing ? <CircularProgress size={18} color="inherit" /> : <UploadFileIcon />
            }
            disabled={selectedFiles.length === 0 || parsing || saving}
            onClick={handleParse}
          >
            {parsing
              ? selectedFiles.length > 1
                ? `Reading ${selectedFiles.length} documents…`
                : 'Reading document…'
              : 'Parse Documents'}
          </PagePrimaryButton>
        </Box>
      </Paper>

      {parsedData && (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" gutterBottom>
            Personal Information
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            Review or update the contact details extracted from your document. Blank fields are
            omitted from generated resumes.
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {PERSONAL_FIELDS.map(({ key, label }) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={key}>
                <TextField
                  fullWidth
                  size="small"
                  label={label}
                  value={personalInfo[key] ?? ''}
                  onChange={(e) => handlePersonalChange(key, e.target.value)}
                  disabled={saving}
                />
              </Grid>
            ))}
          </Grid>

          <Divider sx={{ my: 3 }} />

          <Typography variant="h6" gutterBottom>
            Discovered Sections ({parsedData.sections.length})
          </Typography>
          {existingPortfolio && (
            <Alert severity="info" sx={{ mb: 2.5 }}>
              Saving will replace your portfolio sections with the extracted sections below. To
              merge coursework into Education without touching other sections, use Import Transcript
              instead.
            </Alert>
          )}
          <Divider sx={{ mb: 3 }} />

          <PortfolioImportReview
            sections={parsedData.sections}
            onChange={(sections) => setParsedData({ ...parsedData, sections })}
          />

          <Divider sx={{ my: 3 }} />

          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}
          >
            <Button variant="outlined" onClick={() => navigate('/portfolio')} disabled={saving}>
              Cancel
            </Button>
            <PagePrimaryButton
              startIcon={saving ? <CircularProgress size={18} color="inherit" /> : null}
              onClick={handleApply}
              disabled={saving || parsing}
            >
              {saving ? 'Saving…' : existingPortfolio ? 'Save to Portfolio' : 'Create Portfolio'}
            </PagePrimaryButton>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default PortfolioImportPage;
