import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    post: mocks.post,
  },
}));

import { createResume, duplicateResume, extractJobDetails, fitResumePages } from './resumeService';

describe('resumeService contract fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls the job extraction endpoint', async () => {
    mocks.post.mockResolvedValue({ data: { title: 'Engineer', description: 'Build apps' } });

    const result = await extractJobDetails('https://jobs.example.com/123');

    expect(mocks.post).toHaveBeenCalledWith(
      '/jobs/extract/?url=https%3A%2F%2Fjobs.example.com%2F123'
    );
    expect(result).toEqual({ title: 'Engineer', description: 'Build apps' });
  });

  it('duplicates a resume via POST /resumes/:id/duplicate', async () => {
    const duplicated = { id: 'resume-copy', title: 'Engineer (Copy)' };
    mocks.post.mockResolvedValue({ data: duplicated });

    const result = await duplicateResume('resume-1');

    expect(mocks.post).toHaveBeenCalledWith('/resumes/resume-1/duplicate');
    expect(result).toEqual(duplicated);
  });

  it('forwards optional template_id when creating a resume', async () => {
    const created = { id: 'resume-2', template_id: 'modern' };
    mocks.post.mockResolvedValue({ data: created });

    const result = await createResume(
      {
        job_description: 'Role details',
        template_id: 'modern',
      },
      'request-key'
    );

    expect(mocks.post).toHaveBeenCalledWith(
      '/resumes',
      {
        job_description: 'Role details',
        compile_pdf: true,
        template_id: 'modern',
      },
      { headers: { 'Idempotency-Key': 'request-key' }, timeout: 15000 }
    );
    expect(result).toEqual(created);
  });

  it('forwards optional target_pages when creating a resume', async () => {
    const created = { id: 'resume-3', target_pages: 2 };
    mocks.post.mockResolvedValue({ data: created });

    const result = await createResume(
      {
        job_description: 'Role details',
        target_pages: 2,
      },
      'request-key'
    );

    expect(mocks.post).toHaveBeenCalledWith(
      '/resumes',
      {
        job_description: 'Role details',
        compile_pdf: true,
        target_pages: 2,
      },
      { headers: { 'Idempotency-Key': 'request-key' }, timeout: 15000 }
    );
    expect(result).toEqual(created);
  });

  it('calls POST /resumes/:id/fit-pages with target_pages', async () => {
    const fitResponse = {
      resume: { id: 'resume-1', target_pages: 1, layout_density: 'compact' },
      target_pages: 1,
      actual_pages: 1,
      last_page_fill_ratio: 0.91,
      layout_density: 'compact',
      iterations: 0,
      status: 'fitted_compact',
      message: 'Fitted to 1 page using compact spacing.',
    };
    mocks.post.mockResolvedValue({ data: fitResponse });

    const result = await fitResumePages('resume-1', 1);

    expect(mocks.post).toHaveBeenCalledWith('/resumes/resume-1/fit-pages', {
      target_pages: 1,
    });
    expect(result).toEqual(fitResponse);
  });
});
