import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { env } from '../config/env';
import { getToken, removeToken } from '../utils/auth';
import { emitUnauthorized } from '../utils/authEvents';
import { createDebugger } from '../utils/debug';
import { requestNativeSessionRefresh } from './nativeAuthSession';

const debug = createDebugger('API');

debug.log('API URL:', env.apiUrl);

export const DEFAULT_API_TIMEOUT_MS = 30_000;
export const LONG_API_TIMEOUT_MS = 120_000;

const LONG_RUNNING_PATH_PATTERNS = [
  /\/resumes(?:\/[^/]+\/(?:fit-pages|regenerate|pdf))?/,
  /\/cover-letters(?:\/[^/]+\/(?:generate|pdf))?/,
  /\/jobs\/extract/,
  /\/portfolios\/(?:parse-|generate-skills)/,
  /\/portfolio-websites/,
];

const api: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  timeout: DEFAULT_API_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _nativeAuthRetry?: boolean;
}

const NATIVE_AUTH_REFRESH_EXCLUSIONS = [
  '/auth/password/login',
  '/auth/password/register',
  '/auth/password/refresh',
  '/auth/password/forgot-password',
  '/auth/password/reset-password',
  '/auth/password/request-verification',
  '/auth/password/confirm-verification',
  '/auth/oauth/',
] as const;

let nativeRefreshPromise: Promise<void> | null = null;

const isNativeRefreshExcluded = (url?: string): boolean =>
  NATIVE_AUTH_REFRESH_EXCLUSIONS.some((path) => url?.includes(path));

const refreshNativeSessionOnce = (): Promise<void> => {
  if (!nativeRefreshPromise) {
    nativeRefreshPromise = requestNativeSessionRefresh()
      .then(() => undefined)
      .catch((error: unknown) => {
        removeToken();
        emitUnauthorized();
        throw error;
      })
      .finally(() => {
        nativeRefreshPromise = null;
      });
  }

  return nativeRefreshPromise;
};

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    debug.group(`API Request: ${config.method?.toUpperCase()} ${config.url}`);

    const token = getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
      debug.log('Using auth token');
    }

    if (
      config.timeout === DEFAULT_API_TIMEOUT_MS &&
      config.url &&
      LONG_RUNNING_PATH_PATTERNS.some((pattern) => pattern.test(config.url ?? ''))
    ) {
      config.timeout = LONG_API_TIMEOUT_MS;
    }

    // Clear the default application/json Content-Type on FormData so the runtime emits multipart/form-data with boundary.
    if (config.data instanceof FormData && config.headers) {
      if (typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else {
        delete config.headers['Content-Type'];
      }
    }

    debug.log('Request URL:', `${config.baseURL || ''}${config.url || ''}`);
    debug.groupEnd();
    return config;
  },
  (error) => {
    debug.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response: AxiosResponse) => {
    debug.group(`API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`);
    debug.log('Status:', response.status, response.statusText);
    debug.groupEnd();
    return response;
  },
  async (error: AxiosError) => {
    debug.group('API Error Response');

    if (error.response) {
      debug.error('Status:', error.response.status, error.response.statusText);
      debug.error('Data:', error.response.data);

      if (
        error.response.status === 401 &&
        error.config &&
        !isNativeRefreshExcluded(error.config.url)
      ) {
        const requestConfig = error.config as RetriableRequestConfig;

        if (!requestConfig._nativeAuthRetry) {
          requestConfig._nativeAuthRetry = true;
          debug.warn('Authentication error - refreshing session');

          try {
            await refreshNativeSessionOnce();
            debug.groupEnd();
            return api.request(requestConfig);
          } catch {
            debug.groupEnd();
            return Promise.reject(error);
          }
        }

        debug.warn('Authentication retry failed - clearing token');
        removeToken();
        emitUnauthorized();
      } else if (error.response.status === 404) {
        debug.warn('Resource not found (404):', error.config?.url);
      }
    } else if (error.request) {
      debug.error('No response received. Request details:', error.request);
    } else {
      debug.error('Request setup error:', error.message);
    }

    debug.groupEnd();
    return Promise.reject(error);
  }
);

export default api;
