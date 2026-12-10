import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    post: mocks.post,
  },
}));

import { extractJobDetails } from './resumeService';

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
});
