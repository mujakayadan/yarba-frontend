import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getResumeById: vi.fn(),
  getResumePdf: vi.fn(),
  downloadResumePdf: vi.fn(),
  updateResume: vi.fn(),
  invalidateQueries: vi.fn(),
  setQueryData: vi.fn(),
}));

vi.mock('@mui/material', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@mui/material')>();
  return {
    ...actual,
    useMediaQuery: () => true,
  };
});

vi.mock('react-pdf', () => ({
  Document: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-pdf-document">{children}</div>
  ),
  Page: ({ pageNumber }: { pageNumber: number }) => (
    <div data-testid="mock-pdf-page">Page {pageNumber}</div>
  ),
  pdfjs: { GlobalWorkerOptions: { workerSrc: '' } },
}));

vi.mock('../../utils/pdfConfig', () => ({
  ensurePdfWorkerConfigured: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
  }),
}));

vi.mock('../../providers/QueryProvider', () => ({
  queryClient: {
    invalidateQueries: mocks.invalidateQueries,
    setQueryData: mocks.setQueryData,
  },
}));

vi.mock('../../services/resumeService', () => ({
  getResumeById: mocks.getResumeById,
  getResumePdf: mocks.getResumePdf,
  downloadResumePdf: mocks.downloadResumePdf,
  updateResume: mocks.updateResume,
}));

import EditResumePage from './EditResumePage';

describe('EditResumePage Live Split-Pane PDF Preview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-resume-pdf'),
      revokeObjectURL: vi.fn(),
    });
    mocks.getResumeById.mockResolvedValue({
      id: 'res-1',
      title: 'Acme Backend',
      job_title: 'Backend Engineer',
      company_name: 'Acme',
      job_description: 'Build APIs',
      content: {},
      template_id: 'classic',
      portfolio_id: 'port-1',
      version: 1,
      is_cover_letter: false,
      created_at: '2026-09-01T00:00:00Z',
      updated_at: '2026-09-01T00:00:00Z',
    });
    mocks.getResumePdf.mockResolvedValue(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    mocks.updateResume.mockResolvedValue({
      id: 'res-1',
      title: 'Acme Backend Updated',
      job_title: 'Backend Engineer',
      company_name: 'Acme',
      job_description: 'Build APIs',
      content: {},
      template_id: 'classic',
      portfolio_id: 'port-1',
      version: 2,
      is_cover_letter: false,
      created_at: '2026-09-01T00:00:00Z',
      updated_at: '2026-09-02T00:00:00Z',
    });
  });

  it('opens split-pane preview on Live Preview click and compiles only on explicit refresh', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/resumes/res-1/edit']}>
        <Routes>
          <Route path="/resumes/:id/edit" element={<EditResumePage />} />
        </Routes>
      </MemoryRouter>
    );

    const livePreviewBtn = await screen.findByRole('button', { name: 'Live Preview' });
    await user.click(livePreviewBtn);

    await waitFor(() => {
      expect(screen.getByText('Resume PDF Preview')).toBeInTheDocument();
    });
    expect(mocks.getResumePdf).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText('Resume Name'), ' Updated');
    expect(mocks.getResumePdf).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Refresh PDF' }));

    await waitFor(() => {
      expect(mocks.updateResume).toHaveBeenCalledTimes(1);
      expect(mocks.getResumePdf).toHaveBeenCalledTimes(2);
    });
  });
});
