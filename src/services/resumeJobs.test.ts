import { afterEach, describe, expect, it, vi } from 'vitest';
import api from './api';
import { changeJob, followJob } from './resumeJobs';

vi.mock('./api', () => ({ default: { get: vi.fn(), post: vi.fn() } }));
const get = vi.mocked(api.get);
const id = '0123456789abcdef01234567';
const path = '/jobs/' + id;
const queued = { job_id: id, sequence: 1, state: 'queued', message: 'Queued' };
const done = { ...queued, sequence: 3, state: 'completed', message: 'Ready', resume_id: id };

function stream(...events: unknown[]) {
  const payload = events
    .map((e) => 'event: progress\ndata: ' + JSON.stringify(e) + '\n\n')
    .join('');
  const bytes = new TextEncoder().encode(': keepalive\n\n' + payload);
  return new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
      controller.close();
    },
  });
}

describe('resume job progress', () => {
  afterEach(() => {
    vi.resetAllMocks();
    vi.useRealTimers();
  });
  it('reads fragmented UTF-8, skips duplicates and fetches the published resume', async () => {
    const fitting = { ...queued, state: 'fitting', message: 'Fitting résumé', sequence: 2 };
    get
      .mockResolvedValueOnce({ data: queued })
      .mockResolvedValueOnce({ data: stream(queued, fitting, fitting, done) })
      .mockResolvedValueOnce({ data: { id } });
    const progress = vi.fn();
    const result = await followJob(id, progress, new AbortController().signal);
    expect(result).toEqual({ id });
    expect(progress.mock.calls.map(([job]) => job.message)).toEqual([
      'Queued',
      'Fitting résumé',
      'Ready',
    ]);
    expect(get).toHaveBeenNthCalledWith(
      2,
      path + '/events',
      expect.objectContaining({ headers: { Accept: 'text/event-stream', 'Last-Event-ID': '1' } })
    );
    expect(get).toHaveBeenLastCalledWith('/resumes/' + id);
  });
  it('reloads the original document when regeneration completes', async () => {
    const original = 'abcdef0123456789abcdef01';
    get
      .mockResolvedValueOnce({ data: queued })
      .mockResolvedValueOnce({ data: stream({ ...done, resume_id: original }) })
      .mockResolvedValueOnce({ data: { id: original } });
    expect(await followJob(id, vi.fn(), new AbortController().signal)).toEqual({ id: original });
    expect(get).toHaveBeenLastCalledWith('/resumes/' + original);
  });
  it('recovers after a disconnect and stops at failure', async () => {
    vi.useFakeTimers();
    get
      .mockResolvedValueOnce({ data: queued })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { ...queued, state: 'failed', sequence: 2 } });
    const task = followJob(id, vi.fn(), new AbortController().signal);
    await vi.advanceTimersByTimeAsync(800);
    expect(await task).toBeNull();
    expect(get).toHaveBeenCalledTimes(3);
  });
  it('sends controls only to validated job paths', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: queued });
    await changeJob(id, 'retry');
    expect(api.post).toHaveBeenCalledWith(path + '/retry');
    await expect(changeJob('../other', 'cancel')).rejects.toThrow('Invalid job ID');
  });
});
