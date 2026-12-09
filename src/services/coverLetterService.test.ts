import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  patch: vi.fn(),
  post: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    patch: mocks.patch,
    post: mocks.post,
  },
}));

import { generateCoverLetterPdf, updateCoverLetter } from './coverLetterService';

describe('coverLetterService contract fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses PATCH when updating a cover letter', async () => {
    const updated = { id: 'cl-1', content: 'Updated body' };
    mocks.patch.mockResolvedValue({ data: updated });

    const result = await updateCoverLetter('cl-1', { content: 'Updated body' });

    expect(mocks.patch).toHaveBeenCalledWith('/cover-letters/cl-1', { content: 'Updated body' });
    expect(result).toEqual(updated);
  });

  it('uses POST /cover-letters/:id/pdf to generate a PDF', async () => {
    mocks.post.mockResolvedValue({ data: { pdf_url: 'https://cdn.example/cl-1.pdf' } });

    const result = await generateCoverLetterPdf('cl-1', 45);

    expect(mocks.post).toHaveBeenCalledWith('/cover-letters/cl-1/pdf?timeout=45');
    expect(result).toEqual({ pdf_url: 'https://cdn.example/cl-1.pdf' });
  });
});
