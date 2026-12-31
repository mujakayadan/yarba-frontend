import type { components } from '../types/api.generated';
import api from './api';
import { getResumeById } from './resumeService';

export type GenerationJob = components['schemas']['JobStatus'];

export async function getJobs() {
  return (await api.get<GenerationJob[]>('/jobs')).data;
}

function jobPath(id: string) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new Error('Invalid job ID');
  return '/jobs/' + id;
}

export async function dismissJob(id: string) {
  await api.post(jobPath(id) + '/dismiss');
}

export async function changeJob(id: string, action: 'cancel' | 'retry') {
  return (await api.post<GenerationJob>(jobPath(id) + '/' + action)).data;
}

async function* readEvents(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        if (line.startsWith('data: ')) yield JSON.parse(line.slice(6)) as GenerationJob;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export async function followJob(
  id: string,
  onProgress: (job: GenerationJob) => void,
  signal: AbortSignal
) {
  const path = jobPath(id);
  let job = (await api.get<GenerationJob>(path, { signal })).data;
  let failures = 0;
  while (!signal.aborted) {
    onProgress(job);
    if (job.state === 'completed') {
      if (!job.resume_id || !/^[a-f0-9]{24}$/.test(job.resume_id))
        throw new Error('Missing completed resume');
      return getResumeById(job.resume_id);
    }
    if (job.state === 'failed' || job.state === 'cancelled') return null;
    try {
      const response = await api.get<ReadableStream<Uint8Array>>(path + '/events', {
        adapter: 'fetch',
        responseType: 'stream',
        signal,
        timeout: 60000,
        headers: { Accept: 'text/event-stream', 'Last-Event-ID': String(job.sequence) },
      });
      for await (const next of readEvents(response.data)) {
        if (signal.aborted) return null;
        if (next.job_id !== id || next.sequence <= job.sequence) continue;
        job = next;
        failures = 0;
        if (['failed', 'cancelled', 'completed'].includes(job.state)) break;
        onProgress(job);
      }
      if (['failed', 'cancelled', 'completed'].includes(job.state)) continue;
    } catch {
      if (signal.aborted) return null;
    }
    // Native webviews and buffering proxies may only support the status endpoint.
    await new Promise((resolve) =>
      setTimeout(resolve, Math.min(5000, 750 * 2 ** Math.min(failures++, 3)))
    );
    try {
      job = (await api.get<GenerationJob>(path, { signal })).data;
    } catch (error) {
      if (failures >= 4) throw error;
    }
  }
  return null;
}
