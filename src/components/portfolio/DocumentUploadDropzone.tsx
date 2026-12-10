import {
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
  InsertDriveFile as FileIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  styled,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type React from 'react';
import { useId, useState } from 'react';
import { pickPortfolioDocument } from '../../platform/nativeFilePicker';
import { isNativeRuntime } from '../../platform/nativeRuntime';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { MAX_PORTFOLIO_UPLOAD_FILES, validateDocumentFiles } from '../../utils/uploadFiles';

const UploadBox = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isDragging',
})<{ isDragging?: boolean }>(({ theme, isDragging }) => ({
  border: `2px dashed ${isDragging ? theme.palette.primary.dark : theme.palette.primary.main}`,
  borderRadius: theme.shape.borderRadius,
  padding: theme.spacing(3),
  textAlign: 'center',
  cursor: 'pointer',
  backgroundColor: isDragging ? theme.palette.action.hover : 'transparent',
  transition: 'background-color 0.2s, border-color 0.2s',
  '&:hover': {
    backgroundColor: theme.palette.action.hover,
  },
}));

const HiddenInput = styled('input')({
  display: 'none',
});

const formatFileSize = (bytes: number): string => {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export interface DocumentUploadDropzoneProps {
  files: File[];
  onFilesChange: (nextFiles: File[]) => void;
  onValidationError?: (message: string | null) => void;
  disabled?: boolean;
  nativeTitle?: string;
  desktopTitle?: string;
  helperText?: string;
  chooseLabel?: string;
}

export const DocumentUploadDropzone: React.FC<DocumentUploadDropzoneProps> = ({
  files,
  onFilesChange,
  onValidationError,
  disabled = false,
  nativeTitle = 'Tap to add PDF or DOCX files',
  desktopTitle = 'Drag and drop PDF or DOCX files, or click to browse',
  helperText = `Up to ${MAX_PORTFOLIO_UPLOAD_FILES} files (10 MB per file, 25 MB total).`,
  chooseLabel = 'Choose files',
}) => {
  const inputId = useId();
  const theme = useTheme();
  const isNarrowViewport = useMediaQuery(theme.breakpoints.down('md'));
  const isCompactUpload = isNativeRuntime() || isNarrowViewport;
  const [picking, setPicking] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const isBusy = disabled || picking;
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);

  const appendIncomingFiles = (incoming: File[]) => {
    if (incoming.length === 0) {
      return;
    }
    const { valid, errors } = validateDocumentFiles(incoming, files);
    onFilesChange(valid);
    onValidationError?.(errors.length > 0 ? errors.join(' ') : null);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    appendIncomingFiles(selected);
    event.target.value = '';
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    if (!isBusy) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) {
      return;
    }
    appendIncomingFiles(Array.from(event.dataTransfer.files ?? []));
  };

  const handleNativePick = async () => {
    if (!isNativeRuntime() || isBusy) {
      return;
    }
    setPicking(true);
    onValidationError?.(null);
    try {
      const picked = await pickPortfolioDocument();
      if (picked) {
        appendIncomingFiles([picked]);
      }
    } catch (err: unknown) {
      onValidationError?.(
        extractApiErrorMessage(err, 'Could not open that file. Please try again.')
      );
    } finally {
      setPicking(false);
    }
  };

  const handleRemoveFile = (targetIndex: number) => {
    const nextFiles = files.filter((_, idx) => idx !== targetIndex);
    onFilesChange(nextFiles);
    onValidationError?.(null);
  };

  return (
    <Box>
      {isNativeRuntime() ? (
        <UploadBox
          role="button"
          tabIndex={0}
          aria-label="Add PDF or DOCX files"
          onClick={() => {
            void handleNativePick();
          }}
          onKeyDown={(event) => {
            if (isBusy) {
              return;
            }
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              void handleNativePick();
            }
          }}
        >
          {picking ? (
            <CircularProgress sx={{ mb: 1 }} />
          ) : (
            <CloudUploadIcon fontSize="large" color="primary" sx={{ mb: 1 }} />
          )}
          <Typography variant="h6" gutterBottom>
            {picking ? 'Opening your files…' : nativeTitle}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {helperText}
          </Typography>
          <Button variant="contained" disabled={isBusy} sx={{ mt: 2, minHeight: 44 }}>
            {picking ? 'Opening…' : files.length > 0 ? 'Add another file' : chooseLabel}
          </Button>
        </UploadBox>
      ) : (
        <>
          <HiddenInput
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            id={inputId}
            type="file"
            multiple
            onChange={handleFileSelect}
            disabled={isBusy}
          />
          <label htmlFor={inputId}>
            <UploadBox
              isDragging={isDragging}
              onDragOver={isCompactUpload ? undefined : handleDragOver}
              onDragLeave={isCompactUpload ? undefined : handleDragLeave}
              onDrop={isCompactUpload ? undefined : handleDrop}
            >
              <CloudUploadIcon fontSize="large" color="primary" sx={{ mb: 1 }} />
              <Typography variant="h6" gutterBottom>
                {isCompactUpload ? nativeTitle : desktopTitle}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {helperText}
              </Typography>
              <Button
                variant="contained"
                component="span"
                disabled={isBusy}
                sx={{ mt: 2, minHeight: 44 }}
              >
                {files.length > 0 ? 'Add more files' : chooseLabel}
              </Button>
            </UploadBox>
          </label>
        </>
      )}

      {files.length > 0 && (
        <Box sx={{ mt: 2.5 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 1,
            }}
          >
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
              {files.length} {files.length === 1 ? 'file' : 'files'} selected (
              {formatFileSize(totalBytes)} total)
            </Typography>
            {files.length > 1 && (
              <Button
                size="small"
                color="inherit"
                disabled={isBusy}
                onClick={() => {
                  onFilesChange([]);
                  onValidationError?.(null);
                }}
              >
                Clear all
              </Button>
            )}
          </Box>
          <Stack spacing={1}>
            {files.map((file, idx) => (
              <Paper
                key={`${file.name}-${file.size}-${file.lastModified}`}
                variant="outlined"
                sx={{
                  px: 1.5,
                  py: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.25,
                }}
              >
                <FileIcon color="primary" fontSize="small" />
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography variant="body2" noWrap title={file.name}>
                    {file.name}
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
                  {formatFileSize(file.size)}
                </Typography>
                <IconButton
                  size="small"
                  aria-label={`Remove ${file.name}`}
                  disabled={isBusy}
                  onClick={() => handleRemoveFile(idx)}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Paper>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
};
