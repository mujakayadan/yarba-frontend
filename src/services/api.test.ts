import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  removeToken: vi.fn(),
  emitUnauthorized: vi.fn(),
  getToken: vi.fn(() => 'expired-token'),
}));

vi.mock('../config/env', () => ({
  env: {
    apiUrl: 'http://localhost/api/v1',
  },
}));

vi.mock('./nativeAuthSession', () => ({
  requestNativeSessionRefresh: mocks.refresh,
}));

vi.mock('../utils/auth', () => ({
  getToken: mocks.getToken,
  removeToken: mocks.removeToken,
}));

vi.mock('../utils/authEvents', () => ({
  emitUnauthorized: mocks.emitUnauthorized,
}));

import api from './api';

const successResponse = (config: InternalAxiosRequestConfig): AxiosResponse => ({
  data: { ok: true },
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});

const unauthorizedError = (config: InternalAxiosRequestConfig): AxiosError =>
  new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
    data: { detail: 'Unauthorized' },
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config,
  });

describe('password session response interceptor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getToken.mockReturnValue('expired-token');
  });

  it('refreshes expiring tokens before concurrent requests leave the client', async () => {
    const exp = Math.floor(Date.now() / 1000) + 10;
    mocks.getToken.mockReturnValue('header.' + btoa(JSON.stringify({ exp })) + '.signature');
    mocks.refresh.mockImplementation(async () => {
      await Promise.resolve();
      mocks.getToken.mockReturnValue('fresh');
      return { access_token: 'fresh' };
    });
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      expect(config.headers.Authorization).toBe('Bearer fresh');
      return successResponse(config);
    });
    api.defaults.adapter = adapter;
    await Promise.all([api.get('/jobs'), api.get('/resumes')]);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(2);
  });

  it('refreshes, stores through the refresh service, and retries a request once', async () => {
    mocks.refresh.mockResolvedValue({ access_token: 'new-token' });
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      if (
        (config as InternalAxiosRequestConfig & { _nativeAuthRetry?: boolean })._nativeAuthRetry
      ) {
        return successResponse(config);
      }
      throw unauthorizedError(config);
    });
    api.defaults.adapter = adapter;

    const response = await api.get('/profiles/me');

    expect(response.data).toEqual({ ok: true });
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(mocks.removeToken).not.toHaveBeenCalled();
  });

  it('shares one in-flight refresh across concurrent 401 responses', async () => {
    let resolveRefresh: (() => void) | undefined;
    mocks.refresh.mockReturnValue(
      new Promise((resolve) => {
        resolveRefresh = () => resolve({ access_token: 'new-token' });
      })
    );
    api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      if (
        (config as InternalAxiosRequestConfig & { _nativeAuthRetry?: boolean })._nativeAuthRetry
      ) {
        return successResponse(config);
      }
      throw unauthorizedError(config);
    });

    const firstRequest = api.get('/profiles/me');
    const secondRequest = api.get('/resumes');
    await vi.waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));
    resolveRefresh?.();

    await expect(Promise.all([firstRequest, secondRequest])).resolves.toHaveLength(2);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it('clears authentication and emits unauthorized once when shared refresh fails', async () => {
    mocks.refresh.mockRejectedValue(new Error('Refresh failed'));
    api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw unauthorizedError(config);
    });

    const results = await Promise.allSettled([
      api.get('/profiles/me'),
      api.get('/resumes'),
      api.get('/cover-letters'),
    ]);

    expect(results.every((result) => result.status === 'rejected')).toBe(true);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.removeToken).toHaveBeenCalledTimes(1);
    expect(mocks.emitUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not refresh excluded password endpoints', async () => {
    api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw unauthorizedError(config);
    });

    await expect(
      api.post('/auth/password/login', {
        email: 'user@example.com',
        password: 'wrong',
      })
    ).rejects.toBeInstanceOf(AxiosError);
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(mocks.removeToken).not.toHaveBeenCalled();
  });

  it('does not retry consumed OAuth nonce exchanges', async () => {
    api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw unauthorizedError(config);
    });

    await expect(
      api.post('/auth/oauth/google', { id_token: 'provider-token' })
    ).rejects.toBeInstanceOf(AxiosError);

    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(mocks.removeToken).not.toHaveBeenCalled();
  });

  it('preserves FormData instead of JSON-stringifying when sending multipart payloads', async () => {
    let seenContentType: unknown;
    let seenData: unknown;
    api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      seenContentType =
        typeof config.headers?.get === 'function'
          ? config.headers.get('Content-Type')
          : config.headers?.['Content-Type'];
      seenData = config.data;
      return successResponse(config);
    });

    const formData = new FormData();
    formData.append('file', new Blob(['hello'], { type: 'application/pdf' }), 'resume.pdf');
    await api.post('/portfolios/parse-document', formData);

    expect(seenData).toBeInstanceOf(FormData);
    expect(seenContentType).not.toBe('application/json');
  });

  it('keeps application/json Content-Type for plain JSON requests', async () => {
    let seenContentType: unknown;
    api.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      seenContentType =
        typeof config.headers?.get === 'function'
          ? config.headers.get('Content-Type')
          : config.headers?.['Content-Type'];
      return successResponse(config);
    });

    await api.post('/portfolios/', { skills: [] });

    expect(seenContentType).toBe('application/json');
  });
});
