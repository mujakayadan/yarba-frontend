import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    get: mocks.get,
    post: mocks.post,
    patch: mocks.patch,
  },
}));

import { createApplication, listApplications, updateApplication } from './applicationService';

describe('applicationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a manual application via POST /applications', async () => {
    const created = { id: 'app-1', company_name: 'Acme', status: 'applied' };
    mocks.post.mockResolvedValue({ data: created });

    const payload = {
      company_name: 'Acme',
      job_title: 'Staff Engineer',
      status: 'applied' as const,
      resume_id: 'res-1',
    };
    const result = await createApplication(payload);

    expect(mocks.post).toHaveBeenCalledWith('/applications', payload);
    expect(result).toEqual(created);
  });

  it('updates an application via PATCH /applications/:id', async () => {
    const updated = { id: 'app-1', status: 'interviewing' };
    mocks.patch.mockResolvedValue({ data: updated });

    const result = await updateApplication('app-1', { status: 'interviewing' });

    expect(mocks.patch).toHaveBeenCalledWith('/applications/app-1', { status: 'interviewing' });
    expect(result).toEqual(updated);
  });

  it('lists applications with status filter', async () => {
    mocks.get.mockResolvedValue({ data: { items: [], total: 0 } });

    await listApplications({ skip: 0, limit: 20, status: 'saved' });

    expect(mocks.get).toHaveBeenCalledWith('/applications?skip=0&limit=20&status=saved');
  });
});
