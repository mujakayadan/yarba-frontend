import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createMutateAsync: vi.fn(),
  updateMutateAsync: vi.fn(),
  showSuccess: vi.fn(),
  showError: vi.fn(),
}));

vi.mock('../../hooks/useApplications', () => ({
  useApplications: () => ({
    data: {
      items: [
        {
          id: 'app-1',
          company_name: 'Acme Corp',
          job_title: 'Senior Engineer',
          job_url: 'https://acme.example.com/job/1',
          platform: null,
          resume_id: 'res-1',
          cover_letter_id: null,
          status: 'saved',
          notes: 'Referred by Alex',
          submitted_at: null,
          error_message: null,
          metadata: {},
          created_at: '2026-09-10T10:00:00Z',
          updated_at: '2026-09-11T10:00:00Z',
        },
      ],
      total: 1,
    },
    isLoading: false,
    isFetching: false,
    isError: false,
  }),
  useApplicationMutations: () => ({
    createMutation: {
      mutateAsync: mocks.createMutateAsync,
      isPending: false,
    },
    updateMutation: {
      mutateAsync: mocks.updateMutateAsync,
      isPending: false,
    },
  }),
}));

vi.mock('../../hooks/useResumes', () => ({
  useResumesForSelection: () => ({
    data: {
      resumes: [{ id: 'res-1', resume_name: 'Acme Resume' }],
    },
  }),
}));

vi.mock('../../contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccess: mocks.showSuccess,
    showError: mocks.showError,
  }),
}));

import ApplicationsPage from './ApplicationsPage';

describe('ApplicationsPage manual tracker and inline status update', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens Track Application dialog and submits a new application', async () => {
    const user = userEvent.setup();
    mocks.createMutateAsync.mockResolvedValue({
      id: 'app-2',
      company_name: 'Globex',
      job_title: 'Platform Engineer',
      status: 'applied',
    });

    render(
      <MemoryRouter>
        <ApplicationsPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Track Application' }));

    await user.type(screen.getByLabelText('Company Name'), 'Globex');
    await user.type(screen.getByLabelText('Job Title'), 'Platform Engineer');
    await user.type(screen.getByLabelText('Job Posting URL'), 'https://globex.example.com/role');
    await user.type(screen.getByLabelText('Notes'), 'Applied directly');

    await user.click(screen.getByRole('button', { name: 'Save Application' }));

    await waitFor(() => {
      expect(mocks.createMutateAsync).toHaveBeenCalledWith({
        company_name: 'Globex',
        job_title: 'Platform Engineer',
        job_url: 'https://globex.example.com/role',
        status: 'applied',
        resume_id: null,
        cover_letter_id: null,
        notes: 'Applied directly',
      });
    });
    expect(mocks.showSuccess).toHaveBeenCalledWith('Application tracked');
  });

  it('updates an application status inline via the row dropdown', async () => {
    const user = userEvent.setup();
    mocks.updateMutateAsync.mockResolvedValue({
      id: 'app-1',
      status: 'interviewing',
    });

    render(
      <MemoryRouter>
        <ApplicationsPage />
      </MemoryRouter>
    );

    const statusSelects = screen.getAllByRole('combobox', {
      name: 'Status for Senior Engineer',
    });
    await user.click(statusSelects[0]);
    await user.click(screen.getByRole('option', { name: 'Interviewing' }));

    await waitFor(() => {
      expect(mocks.updateMutateAsync).toHaveBeenCalledWith({
        id: 'app-1',
        data: { status: 'interviewing' },
      });
    });
    expect(mocks.showSuccess).toHaveBeenCalledWith('Application status updated');
  });
});
