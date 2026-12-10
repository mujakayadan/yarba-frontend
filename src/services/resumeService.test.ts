import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    post: mocks.post,
  },
}));

import { createResume, duplicateResume, extractJobDetails } from './resumeService';

describe('resumeService contract fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls /jobs/extract without a trailing slash', async () => {
    mocks.post.mockResolvedValue({ data: { title: 'Engineer', description: 'Build apps' } });

    const result = await extractJobDetails('https://jobs.example.com/123');

    expect(mocks.post).toHaveBeenCalledWith(
      '/jobs/extract?url=https%3A%2F%2Fjobs.example.com%2F123'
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

    const result = await createResume({
      job_description: 'Role details',
      template_id: 'modern',
    });

    expect(mocks.post).toHaveBeenCalledWith('/resumes', {
      job_description: 'Role details',
      generate_pdf: true,
      template_id: 'modern',
    });
    expect(result).toEqual(created);
  });
});
