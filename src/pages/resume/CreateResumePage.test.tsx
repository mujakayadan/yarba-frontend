import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  track: vi.fn(),
  createResume: vi.fn(),
  followJob: vi.fn(),
  changeJob: vi.fn(),
  extractJobDetails: vi.fn(),
  createCoverLetter: vi.fn(),
  createApplication: vi.fn(),
  invalidateQueries: vi.fn(),
  setQueryData: vi.fn(),
  showSuccess: vi.fn(),
  showError: vi.fn(),
}));

vi.mock('@vercel/analytics', () => ({ track: mocks.track }));
vi.mock('../../contexts/PrivacyPreferencesContext', () => ({
  usePrivacyPreferences: () => ({ analyticsEnabled: false }),
}));
vi.mock('../../hooks/useUserProfile', () => ({
  useUserProfile: () => ({ data: null, isLoading: false }),
}));

vi.mock('../../contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccess: mocks.showSuccess,
    showError: mocks.showError,
  }),
}));

vi.mock('../../providers/QueryProvider', () => ({
  queryClient: {
    invalidateQueries: mocks.invalidateQueries,
    setQueryData: mocks.setQueryData,
  },
}));

vi.mock('../../services/resumeJobs', () => ({
  followJob: mocks.followJob,
  changeJob: mocks.changeJob,
}));
vi.mock('../../services/resumeService', () => ({
  createResume: mocks.createResume,
  extractJobDetails: mocks.extractJobDetails,
}));

vi.mock('../../services/coverLetterService', () => ({
  createCoverLetter: mocks.createCoverLetter,
}));

vi.mock('../../services/applicationService', () => ({
  createApplication: mocks.createApplication,
}));

import CreateResumePage from './CreateResumePage';

describe('CreateResumePage Apply Kit and Tailor context', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createResume.mockResolvedValue({ job_id: 'abc', state: 'queued', sequence: 1 });
    mocks.invalidateQueries.mockResolvedValue(undefined);
  });

  it('chains extract -> createResume -> createCoverLetter -> createApplication when Apply Kit is enabled', async () => {
    const user = userEvent.setup();
    mocks.extractJobDetails.mockResolvedValue({
      title: 'Staff Engineer',
      description: 'Build distributed systems',
    });
    mocks.followJob.mockResolvedValue({
      id: 'res-1',
      title: 'Acme Staff Engineer',
      job_title: 'Staff Engineer',
      company_name: 'Acme',
      job_description_url: 'https://jobs.example.com/1',
      template_id: 'modern',
    });
    mocks.createCoverLetter.mockResolvedValue({
      id: 'cl-1',
      resume_id: 'res-1',
      content: 'Dear hiring team...',
    });
    mocks.createApplication.mockResolvedValue({
      id: 'app-1',
      status: 'saved',
    });

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/resumes/new',
            state: { templateId: 'modern', jobTitle: 'Senior Engineer', companyName: 'OldCo' },
          },
        ]}
      >
        <Routes>
          <Route path="/resumes/new" element={<CreateResumePage />} />
          <Route path="/resumes/:id" element={<div>Resume Detail Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/using template "modern"/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('switch', {
        name: /Apply Kit: Also generate matching Cover Letter & track Application/i,
      })
    );
    await user.click(screen.getByRole('tab', { name: 'Job URL' }));
    await user.type(screen.getByLabelText('Job Posting URL'), 'https://jobs.example.com/1');
    await user.click(screen.getByRole('button', { name: 'Create Apply Kit from URL' }));

    expect(await screen.findByText('Resume Detail Page')).toBeInTheDocument();
    expect(mocks.extractJobDetails).toHaveBeenCalledWith('https://jobs.example.com/1');
    expect(mocks.createResume).toHaveBeenCalledWith(
      {
        job_description: 'Build distributed systems',
        job_description_url: 'https://jobs.example.com/1',
        template_id: 'modern',
      },
      expect.any(String)
    );
    expect(mocks.createCoverLetter).toHaveBeenCalledWith({
      resume_id: 'res-1',
      generate_pdf: true,
    });
    expect(mocks.createApplication).toHaveBeenCalledWith({
      company_name: 'Acme',
      job_title: 'Staff Engineer',
      job_url: 'https://jobs.example.com/1',
      status: 'saved',
      resume_id: 'res-1',
      cover_letter_id: 'cl-1',
    });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['resumes'] });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['coverLetters'] });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['applications'] });
  });

  it('handles partial failure cleanly when cover letter generation fails after resume creation', async () => {
    const user = userEvent.setup();
    mocks.followJob.mockResolvedValue({
      id: 'res-2',
      title: 'Beta Engineer',
      template_id: 'classic',
    });
    mocks.createCoverLetter.mockRejectedValue(new Error('LLM rate limit'));

    render(
      <MemoryRouter initialEntries={['/resumes/new']}>
        <Routes>
          <Route path="/resumes/new" element={<CreateResumePage />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(
      screen.getByRole('switch', {
        name: /Apply Kit: Also generate matching Cover Letter & track Application/i,
      })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Job Description' }),
      'Looking for a backend developer'
    );
    await user.click(screen.getByRole('button', { name: 'Create Apply Kit' }));

    await waitFor(() => {
      expect(
        screen.getByText(/Resume created, but matching cover letter generation failed/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'View Resume' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Cover Letter' })).toBeInTheDocument();
    expect(mocks.createApplication).not.toHaveBeenCalled();
  });

  it('opens an isolated game on demand and pauses it for the original resume', async () => {
    const user = userEvent.setup();
    let complete: () => void = () => {};
    mocks.followJob.mockImplementationOnce(
      (_id, report) =>
        new Promise((resolve) => {
          report({ job_id: 'active', state: 'tailoring', message: 'Tailoring' });
          complete = () => {
            report({ job_id: 'active', state: 'completed', message: 'Ready' });
            resolve({ id: 'original' });
          };
        })
    );
    render(
      <MemoryRouter initialEntries={['/resumes/new?job=active']}>
        <Routes>
          <Route path="/resumes/new" element={<CreateResumePage />} />
          <Route path="/resumes/original" element={<div>Original resume</div>} />
        </Routes>
      </MemoryRouter>
    );
    const open = await screen.findByRole('button', { name: /Play Chicken Ninja/ });
    expect(screen.queryByTitle('Chicken Ninja')).toBeNull();
    await user.click(open);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Close game' }));
    expect(screen.queryByTitle('Chicken Ninja')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Play Chicken Ninja/ }));
    const frame = screen.getByTitle('Chicken Ninja') as HTMLIFrameElement;
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
    expect(frame.srcdoc).not.toContain('active');
    if (!frame.contentWindow) throw Error('Missing game frame');
    const message = vi.spyOn(frame.contentWindow, 'postMessage');
    expect(screen.getByText('Tailoring')).toBeVisible();
    await act(async () => complete());
    expect(message).toHaveBeenCalledWith('pause', '*');
    expect(screen.getByTitle('Chicken Ninja')).toBe(frame);
    const view = await screen.findByRole('button', { name: 'View my résumé' });
    expect(view).toHaveFocus();
    await user.click(view);
    expect(await screen.findByText('Original resume')).toBeVisible();
    expect(mocks.followJob).toHaveBeenCalledTimes(1);
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it('keeps cancellation available while playing', async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    mocks.followJob.mockImplementationOnce((_id, report) => {
      report({ job_id: 'waiting', state: 'queued', message: 'Queued' });
      return new Promise(() => {});
    });
    mocks.changeJob.mockResolvedValueOnce({
      job_id: 'waiting',
      state: 'cancelled',
      message: 'Cancelled',
    });
    render(
      <MemoryRouter initialEntries={['/resumes/new?job=waiting']}>
        <CreateResumePage />
      </MemoryRouter>
    );
    expect(await screen.findByText(/automatically tries another model/)).toBeVisible();
    await user.click(await screen.findByRole('button', { name: /Play Chicken Ninja/ }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText('Cancelled')).toBeVisible();
    expect(mocks.changeJob).toHaveBeenCalledWith('waiting', 'cancel');
    await user.click(screen.getByRole('button', { name: 'Close game' }));
    expect(screen.queryByTitle('Chicken Ninja')).toBeNull();
    confirm.mockRestore();
  });

  it('reopens a failed job and retries it without submitting a second resume', async () => {
    const user = userEvent.setup();
    mocks.followJob
      .mockImplementationOnce(async (_id, report) => {
        report({ state: 'failed', message: 'Generation failed', retryable: true });
        return null;
      })
      .mockResolvedValueOnce({ id: 'finished' });
    mocks.changeJob.mockResolvedValueOnce({ state: 'queued', message: 'Retrying' });
    render(
      <MemoryRouter initialEntries={['/resumes/new?job=pending']}>
        <Routes>
          <Route path="/resumes/new" element={<CreateResumePage />} />
          <Route path="/resumes/finished" element={<div>Published resume</div>} />
        </Routes>
      </MemoryRouter>
    );
    await user.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Published resume')).toBeInTheDocument();
    expect(mocks.changeJob).toHaveBeenCalledWith('pending', 'retry');
    expect(mocks.createResume).not.toHaveBeenCalled();
  });
});
