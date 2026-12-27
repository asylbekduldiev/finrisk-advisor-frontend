import { httpRequest, isSimulatedOrAbortError, type DataOrigin } from '@shared';
import { generateScreenerDataset } from '../model/generateDataset';
import type { ScreenerInstrument } from '../model/types';

export interface ScreenerQueryParams {
  q?: string;
  sector?: string;
  maxRisk?: number;
  limit?: number;
}

export interface ScreenerApiResponse {
  total: number;
  count: number;
  source: string;
  database_mode?: string;
  sectors: string[];
  items: ScreenerInstrument[];
}

export interface ScreenerLoadResult {
  items: ScreenerInstrument[];
  total: number;
  origin: DataOrigin;
  sourceLabel: string;
}

let cachedFallbackUniverse: ScreenerInstrument[] | null = null;

function getFallbackUniverse(): ScreenerInstrument[] {
  if (!cachedFallbackUniverse) {
    cachedFallbackUniverse = generateScreenerDataset(2500);
  }
  return cachedFallbackUniverse;
}

function buildQueryString(params: ScreenerQueryParams): string {
  const sp = new URLSearchParams();
  sp.set('limit', String(params.limit ?? 2500));
  if (params.q && params.q.trim()) {
    sp.set('q', params.q.trim());
  }
  if (params.sector && params.sector !== 'all') {
    sp.set('sector', params.sector);
  }
  if (typeof params.maxRisk === 'number' && params.maxRisk < 0.999) {
    sp.set('max_risk', params.maxRisk.toFixed(2));
  }
  return sp.toString();
}

/**
 * Fetches filtered financial instruments reactively from FastAPI (`GET /api/v1/screener/instruments?...`).
 * Supports AbortSignal cancellation so stale in-flight requests are terminated on rapid typing/filtering.
 */
export async function fetchScreenerInstrumentsQuery(
  params: ScreenerQueryParams = {},
  signal?: AbortSignal,
): Promise<ScreenerLoadResult> {
  const qs = buildQueryString(params);
  try {
    const payload = await httpRequest<ScreenerApiResponse>(
      `/screener/instruments?${qs}`,
      { signal, timeoutMs: 12000 },
    );
    return {
      items: payload.items,
      total: payload.total,
      origin: 'live',
      sourceLabel: payload.source || 'Azure Cosmos DB for MongoDB',
    };
  } catch (error) {
    if (isSimulatedOrAbortError(error)) {
      throw error;
    }

    // Offline fallback with identical query filtering semantics
    const q = (params.q ?? '').trim().toLowerCase();
    const sector = params.sector && params.sector !== 'all' ? params.sector : null;
    const maxRisk = typeof params.maxRisk === 'number' ? params.maxRisk : 1.0;

    const filtered = getFallbackUniverse().filter((item) => {
      const okSector = !sector || item.sector === sector;
      const okRisk = item.predictedRiskScore <= maxRisk + 0.001;
      const okQuery =
        q.length === 0 ||
        item.ticker.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q);
      return okSector && okRisk && okQuery;
    });

    return {
      items: filtered.slice(0, params.limit ?? 2500),
      total: filtered.length,
      origin: 'fallback',
      sourceLabel: 'offline-seed',
    };
  }
}

/**
 * Fetches a single instrument by ID or Ticker (`GET /api/v1/screener/instruments/:id`)
 * for the dynamic route `/screener/:instrumentId`.
 */
export async function fetchScreenerInstrumentById(
  instrumentId: string,
  signal?: AbortSignal,
): Promise<{ item: ScreenerInstrument; origin: DataOrigin }> {
  try {
    const item = await httpRequest<ScreenerInstrument>(
      `/screener/instruments/${encodeURIComponent(instrumentId)}`,
      { signal, timeoutMs: 10000 },
    );
    return { item, origin: 'live' };
  } catch (error) {
    if (isSimulatedOrAbortError(error)) {
      throw error;
    }
    const target = instrumentId.trim().toLowerCase();
    const found = getFallbackUniverse().find(
      (x) => x.id.toLowerCase() === target || x.ticker.toLowerCase() === target,
    );
    if (!found) {
      throw new Error(`Financial instrument '${instrumentId}' was not found.`);
    }
    return { item: found, origin: 'fallback' };
  }
}
