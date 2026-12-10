import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createCoverLetter: vi.fn(),
  invalidateQueries: vi.fn(),
  setQueryData: vi.fn(),
}));

vi.mock('../../hooks/useResumes', () => ({
  useResumesForSelection: () => ({
    data: {
      resumes: [
        { id: 'res-1', resume_name: 'Acme Backend Engineer' },
        { id: 'res-2', resume_name: 'Beta Frontend Engineer' },
      ],
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock('../../providers/QueryProvider', () => ({
  queryClient: {
    invalidateQueries: mocks.invalidateQueries,
    setQueryData: mocks.setQueryData,
  },
}));

vi.mock('../../services/coverLetterService', () => ({
  createCoverLetter: mocks.createCoverLetter,
}));

import CoverLetterNewPage from './CoverLetterNewPage';

describe('CoverLetterNewPage resumeId pre-selection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.invalidateQueries.mockResolvedValue(undefined);
  });

  it('pre-selects the resume from ?resumeId= and submits it', async () => {
    const user = userEvent.setup();
    mocks.createCoverLetter.mockResolvedValue({
      id: 'cl-99',
      resume_id: 'res-2',
      content: 'Dear Beta team...',
    });

    render(
      <MemoryRouter initialEntries={['/cover-letters/new?resumeId=res-2']}>
        <Routes>
          <Route path="/cover-letters/new" element={<CoverLetterNewPage />} />
          <Route path="/cover-letters/:id" element={<div>Cover Letter View</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Beta Frontend Engineer')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create Cover Letter' }));

    await waitFor(() => {
      expect(mocks.createCoverLetter).toHaveBeenCalledWith({
        resume_id: 'res-2',
        generate_pdf: true,
      });
    });
    await waitFor(() => {
      expect(screen.getByText('Cover Letter View')).toBeInTheDocument();
    });
  });
});
