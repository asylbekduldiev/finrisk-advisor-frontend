import type { ApiError, NetworkMode } from '../types/common';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1';

const TOKEN_STORAGE_KEY = 'finrisk.access_token';
let currentNetworkMode: NetworkMode = 'normal';

export function setNetworkMode(mode: NetworkMode): void {
  currentNetworkMode = mode;
}

export function getNetworkMode(): NetworkMode {
  return currentNetworkMode;
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Request aborted', 'AbortError'));
      return;
    }

    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Request aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class HttpClientError extends Error implements ApiError {
  readonly code: string;
  readonly status?: number;
  readonly isSimulated: boolean;

  constructor(
    message: string,
    code = 'HTTP_ERROR',
    status?: number,
    isSimulated = false,
  ) {
    super(message);
    this.name = 'HttpClientError';
    this.code = code;
    this.status = status;
    this.isSimulated = isSimulated;
  }
}

interface RequestOptions {
  signal?: AbortSignal;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
}

/**
 * Centralized HTTP client targeting the FinRisk FastAPI backend.
 * Handles Bearer JWT injection, AbortSignal cancellation, timeouts,
 * normalized error payloads, and runtime network simulation.
 */
export async function httpRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    signal,
    method = 'GET',
    body,
    auth = false,
    timeoutMs = 5000,
  } = options;

  if (currentNetworkMode === 'slow') {
    await delay(1350, signal);
  }

  if (currentNetworkMode === 'error') {
    await delay(220, signal);
    throw new HttpClientError(
      `Simulated 503 outage on ${method} ${endpoint}. Switch API Sim back to Normal and click Retry.`,
      'SIMULATED_OUTAGE',
      503,
      true,
    );
  }

  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  signal?.addEventListener('abort', onParentAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (auth) {
      const token = getAuthToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      signal: controller.signal,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      let detail = `FastAPI returned HTTP ${response.status} for ${endpoint}`;
      try {
        const parsed = (await response.json()) as { detail?: string };
        if (parsed.detail) detail = parsed.detail;
      } catch {
        // Ignore non-JSON error body
      }
      throw new HttpClientError(detail, 'HTTP_NON_OK', response.status);
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

export function isSimulatedOrAbortError(error: unknown): boolean {
  if (error instanceof HttpClientError && error.isSimulated) return true;
  if (error instanceof DOMException && error.name === 'AbortError') return true;
  if (error instanceof Error && error.name === 'AbortError') return true;
  return false;
}
