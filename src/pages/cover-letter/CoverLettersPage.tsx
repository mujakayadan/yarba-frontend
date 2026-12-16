import { ContentCopy as DuplicateIcon } from '@mui/icons-material';
import { ListItemIcon, MenuItem, Typography } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import type React from 'react';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DocumentListPage } from '../../components/common/DocumentListPage';
import { useToast } from '../../contexts/ToastContext';
import { useCoverLetters } from '../../hooks/useCoverLetters';
import { useResumesForSelection } from '../../hooks/useResumes';
import { coverLetterKeys } from '../../lib/queryKeys';
import { queryClient } from '../../providers/QueryProvider';
import {
  deleteCoverLetter,
  downloadCoverLetterPdf,
  duplicateCoverLetter,
  generateCoverLetterPdf,
} from '../../services/coverLetterService';
import type { CoverLetter } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { resolvePdfBlob } from '../../utils/pdfDownload';

const CoverLettersPage: React.FC = () => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: resumesSelection } = useResumesForSelection();
  const resumeTitles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const resume of resumesSelection?.resumes ?? []) {
      map[resume.id] = resume.resume_name;
    }
    return map;
  }, [resumesSelection?.resumes]);

  const getCoverLetterTitle = useCallback(
    (cl: CoverLetter) =>
      resumeTitles[cl.resume_id] || `Cover Letter (${cl.resume_id.substring(0, 8)})`,
    [resumeTitles]
  );

  const {
    data: coverLettersData,
    isLoading,
    isFetching,
  } = useCoverLetters(
    useMemo(
      () => ({
        skip: (page - 1) * pageSize,
        limit: pageSize,
        sort_by: 'updated_desc',
      }),
      [page, pageSize]
    )
  );

  const coverLetters = useMemo(() => {
    const items = coverLettersData?.items ?? [];
    if (!searchTerm) return items;
    const query = searchTerm.toLowerCase();
    return items.filter((cl) => getCoverLetterTitle(cl).toLowerCase().includes(query));
  }, [coverLettersData?.items, searchTerm, getCoverLetterTitle]);

  const deleteCoverLetterMutation = useMutation({
    mutationFn: deleteCoverLetter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
    },
  });

  const duplicateCoverLetterMutation = useMutation({
    mutationFn: duplicateCoverLetter,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coverLetterKeys.all });
      showSuccess('Cover letter duplicated');
    },
    onError: (err: unknown) => {
      showError(extractApiErrorMessage(err, 'Failed to duplicate cover letter'));
    },
  });

  return (
    <DocumentListPage<CoverLetter>
      title="Cover letters"
      description="Generate a focused cover letter from one of your tailored resumes."
      createLabel="Create cover letter"
      onCreate={() => navigate('/cover-letters/new')}
      searchPlaceholder="Search cover letters..."
      searchTerm={searchTerm}
      onSearchChange={(value) => {
        setSearchTerm(value);
        setPage(1);
      }}
      emptyTitle="Create your first cover letter"
      emptyDescription="Choose an existing resume and Yarba will write a matching letter for that role."
      emptySearchTitle="No matching cover letters"
      loading={isLoading || isFetching}
      items={coverLetters}
      total={coverLettersData?.total ?? 0}
      page={page}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      itemNoun="cover letter"
      tableAriaLabel="cover letters table"
      getId={(cl) => cl.id}
      getTitle={getCoverLetterTitle}
      getUpdatedAt={(cl) => cl.updated_at}
      columns={[
        {
          label: 'Title',
          render: (cl) => (
            <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
              {getCoverLetterTitle(cl)}
            </Typography>
          ),
        },
      ]}
      onView={(cl) => navigate(`/cover-letters/${cl.id}`)}
      onEdit={(cl) => navigate(`/cover-letters/${cl.id}/edit`)}
      onDelete={(id) => deleteCoverLetterMutation.mutateAsync(id)}
      onPreviewPdf={async (cl) =>
        resolvePdfBlob(await generateCoverLetterPdf(cl.id), () => downloadCoverLetterPdf(cl.id))
      }
      onDownloadPdf={async (cl) =>
        cl.has_pdf
          ? downloadCoverLetterPdf(cl.id)
          : resolvePdfBlob(await generateCoverLetterPdf(cl.id), () => downloadCoverLetterPdf(cl.id))
      }
      getPdfFilename={(cl) => `${getCoverLetterTitle(cl)}.pdf`}
      extraMenuItems={(cl, closeMenu) => (
        <MenuItem
          disabled={duplicateCoverLetterMutation.isPending}
          onClick={() => {
            closeMenu();
            void duplicateCoverLetterMutation.mutateAsync(cl.id).catch(() => undefined);
          }}
        >
          <ListItemIcon>
            <DuplicateIcon fontSize="small" />
          </ListItemIcon>
          Duplicate
        </MenuItem>
      )}
      deleteDialogTitle="Confirm Delete"
      deleteDialogBody="Are you sure you want to delete this cover letter? This action cannot be undone."
    />
  );
};

export default CoverLettersPage;
