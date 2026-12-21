import { httpRequest, isSimulatedOrAbortError, type DataOrigin } from '@shared';
import { generateScreenerDataset } from '../model/generateDataset';
import type { ScreenerInstrument } from '../model/types';

export interface ScreenerApiResponse {
  total: number;
  count: number;
  source: string;
  sectors: string[];
  items: ScreenerInstrument[];
}

export interface ScreenerLoadResult {
  items: ScreenerInstrument[];
  origin: DataOrigin;
  sourceLabel: string;
}

let cachedResult: ScreenerLoadResult | null = null;

export function clearScreenerCache(): void {
  cachedResult = null;
}

/**
 * Fetches the 2,500-instrument FinRisk Market & Risk Screener universe from
 * FastAPI (`GET /api/v1/screener/instruments?limit=2500`).
 * Falls back to the deterministic local seed generator only if the backend is unreachable.
 */
export async function fetchScreenerInstruments(
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<ScreenerLoadResult> {
  if (cachedResult && !forceRefresh) {
    return cachedResult;
  }

  try {
    const payload = await httpRequest<ScreenerApiResponse>(
      '/screener/instruments?limit=2500',
      { signal, timeoutMs: 12000 },
    );

    const result: ScreenerLoadResult = {
      items: payload.items,
      origin: 'live',
      sourceLabel: payload.source || 'fastapi-mongodb',
    };
    cachedResult = result;
    return result;
  } catch (error) {
    if (isSimulatedOrAbortError(error)) {
      throw error;
    }

    // Offline / local static preview fallback — generated lazily only when backend is unreachable
    const fallback: ScreenerLoadResult = {
      items: generateScreenerDataset(2500),
      origin: 'fallback',
      sourceLabel: 'offline-seed',
    };
    cachedResult = fallback;
    return fallback;
  }
}
