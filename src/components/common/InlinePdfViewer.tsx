import { Refresh as RefreshIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useState } from 'react';
import { ensurePdfWorkerConfigured } from '../../utils/pdfConfig';

type ReactPdfModule = typeof import('react-pdf');

interface InlinePdfViewerProps {
  title?: string;
  pdfUrl: string | null;
  loading: boolean;
  error: string | null;
  pageNumber: number;
  numPages: number | null;
  onRefresh: () => void;
  onDocumentLoadSuccess: (payload: { numPages: number }) => void;
  onPrevious: () => void;
  onNext: () => void;
  onLoadError?: (error: Error) => void;
  hasUnsavedChanges?: boolean;
  pageWidth?: number;
}

export const InlinePdfViewer: React.FC<InlinePdfViewerProps> = ({
  title = 'Live PDF Preview',
  pdfUrl,
  loading,
  error,
  pageNumber,
  numPages,
  onRefresh,
  onDocumentLoadSuccess,
  onPrevious,
  onNext,
  onLoadError,
  hasUnsavedChanges = false,
  pageWidth = 520,
}) => {
  const [reactPdf, setReactPdf] = useState<ReactPdfModule | null>(null);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [failedPdfUrl, setFailedPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setViewerError(null);

    const loadModule = async () => {
      try {
        await ensurePdfWorkerConfigured();
        const mod = await import('react-pdf');
        if (!cancelled) {
          setReactPdf(mod);
        }
      } catch {
        if (!cancelled) {
          setViewerError('PDF viewer could not be initialized.');
        }
      }
    };

    void loadModule();

    return () => {
      cancelled = true;
    };
  }, []);

  const Document = reactPdf?.Document;
  const Page = reactPdf?.Page;
  const activeViewerError =
    viewerError && (failedPdfUrl === null || failedPdfUrl === pdfUrl) ? viewerError : null;
  const displayError = error || activeViewerError;

  return (
    <Paper
      elevation={2}
      sx={{
        p: 2,
        position: 'sticky',
        top: 16,
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'calc(100vh - 32px)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1,
          mb: 1,
        }}
      >
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
          {hasUnsavedChanges && (
            <Typography variant="caption" sx={{ color: 'warning.main' }}>
              Unsaved edits — click Refresh PDF to save & recompile
            </Typography>
          )}
        </Box>
        <Button
          size="small"
          variant="outlined"
          startIcon={loading ? <CircularProgress size={16} /> : <RefreshIcon />}
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh PDF'}
        </Button>
      </Box>

      <Divider sx={{ mb: 1.5 }} />

      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: pdfUrl && !loading ? 'flex-start' : 'center',
          minHeight: 420,
          bgcolor: 'grey.100',
          borderRadius: 1,
          p: 1.5,
        }}
      >
        {loading ? (
          <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Compiling PDF preview...
            </Typography>
          </Stack>
        ) : displayError ? (
          <Alert severity="error" sx={{ width: '100%' }}>
            {displayError}
          </Alert>
        ) : pdfUrl && Document && Page ? (
          <Box sx={{ border: '1px solid', borderColor: 'divider', bgcolor: 'common.white' }}>
            <Document
              file={pdfUrl}
              onLoadSuccess={onDocumentLoadSuccess}
              onLoadError={(err) => {
                setFailedPdfUrl(pdfUrl);
                setViewerError('Failed to render PDF preview.');
                onLoadError?.(err);
              }}
              loading={<CircularProgress />}
              error={<Typography color="error">Failed to load PDF</Typography>}
            >
              <Page
                pageNumber={pageNumber}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                width={pageWidth}
              />
            </Document>
          </Box>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Click &ldquo;Refresh PDF&rdquo; to load the compiled PDF preview.
          </Typography>
        )}
      </Box>

      <Stack
        direction="row"
        sx={{ mt: 1.5, justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {numPages ? `Page ${pageNumber} of ${numPages}` : 'No pages loaded'}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            size="small"
            variant="outlined"
            onClick={onPrevious}
            disabled={pageNumber <= 1 || !numPages}
          >
            Previous
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={onNext}
            disabled={!numPages || pageNumber >= numPages}
          >
            Next
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};
