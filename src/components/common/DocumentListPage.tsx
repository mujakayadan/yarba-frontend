import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  MoreVert as MoreVertIcon,
  PictureAsPdf as PdfIcon,
  Search as SearchIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  ButtonGroup,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  InputAdornment,
  InputLabel,
  ListItemIcon,
  Menu,
  MenuItem,
  Pagination,
  Paper,
  Select,
  type SelectChangeEvent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';
import { exportPdfBlob, pdfExportActionLabel } from '../../utils/pdfDownload';
import { EmptyState } from './EmptyState';
import { MobileRecordCard, MoreOptionsButton } from './MobileRecordCard';
import { PdfPreviewDialog } from './PdfPreviewDialog';
import { ResponsiveRecordList } from './ResponsiveRecordList';
import { useCompactDialogProps } from './useCompactDialog';
import { ViewPageHeader } from './ViewPageHeader';

const PAGE_SIZE_OPTIONS = [10, 25, 50];

export interface DocumentListColumn<T> {
  label: string;
  render: (item: T) => React.ReactNode;
}

interface PdfOperation {
  itemId: string;
  action: 'preview' | 'download';
}

export interface DocumentListPageProps<T> {
  title: string;
  description: string;
  createLabel: string;
  onCreate: () => void;
  searchPlaceholder: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  emptyTitle: string;
  emptyDescription: string;
  emptySearchTitle: string;
  loading: boolean;
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  itemNoun: string;
  tableAriaLabel: string;
  getId: (item: T) => string;
  getTitle: (item: T) => string;
  getSubtitle?: (item: T) => string | undefined;
  getUpdatedAt: (item: T) => string;
  columns: DocumentListColumn<T>[];
  onView: (item: T) => void;
  onEdit: (item: T) => void;
  onDelete: (id: string) => Promise<void>;
  onPreviewPdf: (item: T) => Promise<Blob>;
  onDownloadPdf: (item: T) => Promise<Blob>;
  getPdfFilename: (item: T) => string;
  beforePdfAction?: (item: T) => boolean;
  onPdfError?: (error: unknown, item: T) => string | undefined;
  extraMenuItems?: (item: T, closeMenu: () => void) => React.ReactNode;
  deleteDialogTitle: string;
  deleteDialogBody: string;
  extraDialogs?: React.ReactNode;
}

export function DocumentListPage<T>({
  title,
  description,
  createLabel,
  onCreate,
  searchPlaceholder,
  searchTerm,
  onSearchChange,
  emptyTitle,
  emptyDescription,
  emptySearchTitle,
  loading,
  items,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemNoun,
  tableAriaLabel,
  getId,
  getTitle,
  getSubtitle,
  getUpdatedAt,
  columns,
  onView,
  onEdit,
  onDelete,
  onPreviewPdf,
  onDownloadPdf,
  getPdfFilename,
  beforePdfAction,
  onPdfError,
  extraMenuItems,
  deleteDialogTitle,
  deleteDialogBody,
  extraDialogs,
}: DocumentListPageProps<T>) {
  const { showError } = useToast();
  const pdfPreview = usePdfPreview();
  const compactDialog = useCompactDialogProps();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pdfOperation, setPdfOperation] = useState<PdfOperation | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');

  const selectedItem = items.find((item) => getId(item) === selectedItemId) ?? null;
  const generatingPdf = pdfOperation !== null;
  const isPdfPreviewLoading = (id: string) =>
    pdfOperation?.action === 'preview' && pdfOperation.itemId === id;

  const closeMenu = () => setAnchorEl(null);

  const openMenu = (event: React.MouseEvent<HTMLElement>, id: string) => {
    setAnchorEl(event.currentTarget);
    setSelectedItemId(id);
  };

  const handlePageSizeSelect = (event: SelectChangeEvent<number>) => {
    const nextSize = event.target.value as number;
    const firstItemIndex = (page - 1) * pageSize;
    onPageSizeChange(nextSize);
    onPageChange(Math.floor(firstItemIndex / nextSize) + 1);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedItemId) return;
    setDeleting(true);
    try {
      await onDelete(selectedItemId);
      const totalPages = Math.ceil((total - 1) / pageSize);
      if (page > totalPages && totalPages > 0) {
        onPageChange(totalPages);
      }
    } catch (err: unknown) {
      showError(extractApiErrorMessage(err, `Failed to delete ${itemNoun}`));
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
      closeMenu();
    }
  };

  const runPdfAction = async (item: T, action: 'preview' | 'download') => {
    if (pdfOperation) return;
    if (beforePdfAction && !beforePdfAction(item)) {
      closeMenu();
      return;
    }

    const id = getId(item);
    setPdfOperation({ itemId: id, action });
    try {
      if (action === 'preview') {
        setPreviewTitle(getTitle(item));
        const blob = await onPreviewPdf(item);
        pdfPreview.openPreviewFromBlob(blob);
        setSelectedItemId(id);
      } else {
        const blob = await onDownloadPdf(item);
        await exportPdfBlob(blob, getPdfFilename(item));
      }
    } catch (err: unknown) {
      let msg = onPdfError?.(err, item);
      if (!msg) {
        const axiosData = (err as { response?: { data?: unknown } })?.response?.data;
        if (axiosData instanceof Blob) {
          try {
            const text = await axiosData.text();
            msg = text || undefined;
          } catch {
            // Fall through to generic extractor.
          }
        }
      }
      showError(
        msg ??
          extractApiErrorMessage(err, `Failed to ${action === 'preview' ? 'load' : 'download'} PDF`)
      );
    } finally {
      setPdfOperation(null);
      if (action === 'download') {
        closeMenu();
      }
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);

  return (
    <Box sx={{ width: '100%', px: { xs: 2.5, sm: 3 }, pt: 2, pb: 3 }}>
      <ViewPageHeader
        title={title}
        description={description}
        action={
          <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={onCreate}>
            {createLabel}
          </Button>
        }
      />

      <Paper sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder={searchPlaceholder}
          variant="outlined"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState
          title={searchTerm ? emptySearchTitle : emptyTitle}
          description={
            searchTerm ? 'Try a different search term or clear the search field.' : emptyDescription
          }
          primaryAction={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={searchTerm ? () => onSearchChange('') : onCreate}
            >
              {searchTerm ? 'Clear search' : createLabel}
            </Button>
          }
        />
      ) : (
        <>
          <ResponsiveRecordList
            cards={items.map((item) => {
              const id = getId(item);
              const itemTitle = getTitle(item);
              return (
                <MobileRecordCard
                  key={id}
                  title={itemTitle}
                  subtitle={getSubtitle?.(item)}
                  meta={`Updated ${formatDate(getUpdatedAt(item))}`}
                  onOpen={() => onView(item)}
                  menuButton={
                    <MoreOptionsButton
                      label={`More options for ${itemTitle}`}
                      onClick={(e) => openMenu(e, id)}
                    >
                      <MoreVertIcon />
                    </MoreOptionsButton>
                  }
                  actions={
                    <>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<VisibilityIcon />}
                        onClick={() => onView(item)}
                      >
                        View
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={
                          isPdfPreviewLoading(id) ? <CircularProgress size={16} /> : <PdfIcon />
                        }
                        onClick={() => void runPdfAction(item, 'preview')}
                        disabled={generatingPdf}
                      >
                        {isPdfPreviewLoading(id) ? 'Loading...' : 'See PDF'}
                      </Button>
                    </>
                  }
                />
              );
            })}
            table={
              <TableContainer component={Paper} sx={{ mb: 3 }}>
                <Table sx={{ minWidth: 650 }} aria-label={tableAriaLabel}>
                  <TableHead>
                    <TableRow>
                      {columns.map((col) => (
                        <TableCell
                          key={col.label}
                          sx={{ fontWeight: 'bold', fontSize: '0.875rem' }}
                        >
                          {col.label}
                        </TableCell>
                      ))}
                      <TableCell sx={{ fontWeight: 'bold', fontSize: '0.875rem' }}>
                        Last Updated
                      </TableCell>
                      <TableCell
                        sx={{ fontWeight: 'bold', fontSize: '0.875rem', textAlign: 'center' }}
                      >
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.map((item) => {
                      const id = getId(item);
                      return (
                        <TableRow
                          key={id}
                          hover
                          sx={{ cursor: 'pointer', height: 72 }}
                          onClick={() => onView(item)}
                        >
                          {columns.map((col) => (
                            <TableCell key={col.label}>{col.render(item)}</TableCell>
                          ))}
                          <TableCell>
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                              {formatDate(getUpdatedAt(item))}
                            </Typography>
                          </TableCell>
                          <TableCell
                            sx={{ textAlign: 'center' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ButtonGroup size="small" variant="outlined">
                              <Tooltip title="View" placement="top">
                                <Button
                                  aria-label={`View ${getTitle(item)}`}
                                  onClick={() => onView(item)}
                                >
                                  <VisibilityIcon fontSize="small" />
                                </Button>
                              </Tooltip>
                              <Tooltip title="See PDF" placement="top">
                                <Button
                                  variant="outlined"
                                  startIcon={
                                    isPdfPreviewLoading(id) ? (
                                      <CircularProgress size={16} />
                                    ) : (
                                      <PdfIcon />
                                    )
                                  }
                                  onClick={() => void runPdfAction(item, 'preview')}
                                  disabled={generatingPdf}
                                >
                                  {isPdfPreviewLoading(id) ? 'Loading...' : 'See PDF'}
                                </Button>
                              </Tooltip>
                              <Tooltip title="Delete" placement="top">
                                <Button
                                  aria-label={`Delete ${getTitle(item)}`}
                                  onClick={() => {
                                    setSelectedItemId(id);
                                    setDeleteDialogOpen(true);
                                  }}
                                  color="error"
                                >
                                  <DeleteIcon fontSize="small" />
                                </Button>
                              </Tooltip>
                              <Tooltip title="More options" placement="top">
                                <Button
                                  aria-label={`More options for ${getTitle(item)}`}
                                  onClick={(e) => openMenu(e, id)}
                                >
                                  <MoreVertIcon fontSize="small" />
                                </Button>
                              </Tooltip>
                            </ButtonGroup>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            }
          />

          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              flexWrap: 'wrap',
              gap: 2,
              mb: 4,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {total === 0
                  ? 'No results'
                  : `Showing ${startItem}-${endItem} of ${total} ${itemNoun}${total !== 1 ? 's' : ''}`}
              </Typography>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel id="page-size-select-label">Page Size</InputLabel>
                <Select
                  labelId="page-size-select-label"
                  id="page-size-select"
                  value={pageSize}
                  label="Page Size"
                  onChange={handlePageSizeSelect}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <MenuItem key={size} value={size}>
                      {size} per page
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Pagination
              count={Math.max(1, Math.ceil(total / pageSize))}
              page={page}
              onChange={(_, value) => {
                onPageChange(value);
                window.scrollTo(0, 0);
              }}
              color="primary"
              size="large"
              showFirstButton
              showLastButton
            />
          </Box>
        </>
      )}

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={closeMenu}>
        <MenuItem
          onClick={() => {
            if (selectedItem) {
              onView(selectedItem);
              closeMenu();
            }
          }}
        >
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          View
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedItem) {
              onEdit(selectedItem);
              closeMenu();
            }
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedItem) {
              closeMenu();
              void runPdfAction(selectedItem, 'preview');
            }
          }}
        >
          <ListItemIcon>
            <PdfIcon fontSize="small" />
          </ListItemIcon>
          See PDF
        </MenuItem>
        <MenuItem
          disabled={generatingPdf}
          onClick={() => {
            if (selectedItem) {
              void runPdfAction(selectedItem, 'download');
            }
          }}
        >
          <ListItemIcon>
            <PdfIcon fontSize="small" />
          </ListItemIcon>
          {pdfExportActionLabel()}
        </MenuItem>
        {selectedItem && extraMenuItems?.(selectedItem, closeMenu)}
        <Divider />
        <MenuItem onClick={() => setDeleteDialogOpen(true)} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'error.main' }}>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>

      <Dialog
        {...compactDialog}
        open={deleteDialogOpen}
        onClose={() => {
          if (deleting) return;
          setDeleteDialogOpen(false);
          closeMenu();
        }}
      >
        <DialogTitle>{deleteDialogTitle}</DialogTitle>
        <DialogContent>
          <DialogContentText>{deleteDialogBody}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setDeleteDialogOpen(false);
              closeMenu();
            }}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void handleDeleteConfirm()}
            color="error"
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={16} /> : <DeleteIcon />}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      <PdfPreviewDialog
        open={pdfPreview.open}
        title={`${previewTitle || title} PDF Preview`}
        pdfUrl={pdfPreview.pdfUrl}
        pageNumber={pdfPreview.pageNumber}
        numPages={pdfPreview.numPages}
        onClose={pdfPreview.closePreview}
        onDocumentLoadSuccess={pdfPreview.onDocumentLoadSuccess}
        onPrevious={pdfPreview.previousPage}
        onNext={pdfPreview.nextPage}
        onLoadError={(loadErr) => showError(loadErr.message)}
        footerActions={
          pdfPreview.pdfUrl && selectedItem ? (
            <Button
              variant="contained"
              startIcon={
                generatingPdf ? <CircularProgress size={16} color="inherit" /> : <PdfIcon />
              }
              onClick={() => void runPdfAction(selectedItem, 'download')}
              disabled={generatingPdf}
              size="small"
            >
              {generatingPdf ? 'Downloading...' : pdfExportActionLabel(true)}
            </Button>
          ) : undefined
        }
      />

      {extraDialogs}
    </Box>
  );
}
