import {
  Profiler,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { BarChart3, ExternalLink, RefreshCw, Table2, Zap } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Skeleton,
  useDebounce,
} from '@shared';
import { SCREENER_SECTORS } from '../model/generateDataset';
import { screenerPerfTracker } from '../model/perfTracker';
import { computeScreenerSummary } from '../model/riskSummary';
import {
  clearScreenerError,
  fetchScreenerByQuery,
  selectScreenerSlice,
} from '../model/screenerSlice';
import type { ScreenerInstrument } from '../model/types';
import { ScreenerKpiBar } from './ScreenerKpiBar';
import { VirtualizedScreenerGrid } from './VirtualizedScreenerGrid';

const LazyScreenerChartsView = lazy(() => import('./ScreenerChartsView'));
const LazyScreenerXaiModal = lazy(() => import('./ScreenerXaiModal'));

type SortKey = 'predictedRiskScore' | 'sharpeRatio' | 'price' | 'changePct';
type SubView = 'grid' | 'charts';
type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

function parseSortKey(val: string | null): SortKey {
  if (val === 'sharpeRatio' || val === 'price' || val === 'changePct') return val;
  return 'predictedRiskScore';
}

function parseMaxRisk(val: string | null): number {
  const num = Number(val);
  if (Number.isFinite(num) && num >= 0.15 && num <= 1.0) return num;
  return 1.0;
}

/**
 * Reactive Market & Risk Screener (LO1, LO2, LO3):
 *  - URL Query-String synchronized filters (`?q=...&sector=...&maxRisk=...&sort=...&view=...`)
 *  - Redux Toolkit `createAsyncThunk` with automatic `promise.abort()` cancellation
 *    (eliminating race conditions and stale out-of-order API updates)
 *  - Dynamic detail navigation to `/screener/:instrumentId` preserving filter state
 *  - react-window virtualization + React.memo + useMemo + useCallback + React.lazy Recharts
 */
export function ScreenerContainer() {
  const dispatch = useDispatch<AnyDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const slice = useSelector(selectScreenerSlice);

  // URL Query-String driven filter state
  const urlQuery = searchParams.get('q') ?? '';
  const sectorFilter = searchParams.get('sector') ?? 'all';
  const maxRisk = parseMaxRisk(searchParams.get('maxRisk'));
  const sortBy = parseSortKey(searchParams.get('sort'));
  const subView: SubView = searchParams.get('view') === 'charts' ? 'charts' : 'grid';

  // Local input buffer synced with URL so typing is 60fps while URL updates cleanly
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [watchlist, setWatchlist] = useState<Set<string>>(
    () => new Set(['inst-0001', 'inst-0003']),
  );
  const [selectedAsset, setSelectedAsset] = useState<ScreenerInstrument | null>(
    null,
  );
  const [marketPulse, setMarketPulse] = useState(0);

  // Keep input synchronized if user hits browser Back/Forward
  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  const debouncedQuery = useDebounce(searchInput, 220);

  // Helper to update URL query params cleanly without cluttering default values
  const updateUrlParams = useCallback(
    (patch: Record<string, string | null>, replace = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (!v || v === 'all' || (k === 'maxRisk' && Number(v) >= 0.999) || (k === 'sort' && v === 'predictedRiskScore') || (k === 'view' && v === 'grid')) {
              next.delete(k);
            } else {
              next.set(k, v);
            }
          }
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  // Sync debounced search query into URL query string (?q=...)
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed !== urlQuery) {
      updateUrlParams({ q: trimmed || null }, true);
    }
  }, [debouncedQuery, urlQuery, updateUrlParams]);

  // Reactive Redux Toolkit async request with automatic cancellation of superseded calls
  useEffect(() => {
    const promise = dispatch(
      fetchScreenerByQuery({
        q: debouncedQuery,
        sector: sectorFilter,
        maxRisk,
        limit: 2500,
      }),
    );

    // switchMap-equivalent cancellation: abort in-flight HTTP request if filters change
    return () => {
      promise.abort();
    };
  }, [dispatch, debouncedQuery, sectorFilter, maxRisk, reloadNonce]);

  const sortedAssets = useMemo(() => {
    return [...slice.items].sort((a, b) =>
      sortBy === 'sharpeRatio' || sortBy === 'changePct'
        ? b[sortBy] - a[sortBy]
        : a[sortBy] - b[sortBy],
    );
  }, [slice.items, sortBy]);

  const summary = useMemo(() => {
    screenerPerfTracker.summaryComputations += 1;
    return computeScreenerSummary(sortedAssets);
  }, [sortedAssets]);

  const handleToggleWatchlist = useCallback((id: string) => {
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Navigates to dynamic route `/screener/:instrumentId` while preserving current URL filters
  const handleInspectAsset = useCallback(
    (asset: ScreenerInstrument) => {
      navigate(`/screener/${encodeURIComponent(asset.ticker)}`, {
        state: { fromSearch: location.search, assetPreview: asset },
      });
    },
    [navigate, location.search],
  );

  const handleCloseModal = useCallback(() => {
    setSelectedAsset(null);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const handleProfilerRender = useCallback(
    (
      _id: string,
      _phase: 'mount' | 'update' | 'nested-update',
      actualDuration: number,
      baseDuration: number,
    ) => {
      screenerPerfTracker.recordCommit(
        'a2-v2-optimized',
        actualDuration,
        baseDuration,
      );
    },
    [],
  );

  const snap = window.__FINRISK_PERF__;
  const isInitialLoading = slice.status === 'loading' && slice.items.length === 0;

  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <div className="row-gap">
            <h1 style={{ margin: 0, fontSize: 21, letterSpacing: '-0.02em' }}>
              Reactive Market Screener ({slice.total ? slice.total.toLocaleString() : '2,500'} Instruments)
            </h1>
            <Badge tone="success">RTK Async + URL Sync</Badge>
            <Badge tone={slice.origin === 'live' ? 'info' : 'warning'}>
              {slice.origin === 'live' ? slice.sourceLabel : 'OFFLINE SEED'}
            </Badge>
            {slice.status === 'loading' && (
              <Badge tone="warning">Syncing API...</Badge>
            )}
          </div>
          <p className="muted" style={{ margin: '3px 0 0' }}>
            Redux Toolkit createAsyncThunk · AbortController race-condition guard · URL Query Filters · react-window
          </p>
        </div>

        <div className="row-gap">
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${subView === 'grid' ? 'active' : ''}`}
              onClick={() => updateUrlParams({ view: 'grid' }, false)}
            >
              <Table2 size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Virtualized Grid ({sortedAssets.length.toLocaleString()})
            </button>
            <button
              type="button"
              className={`segmented-btn ${subView === 'charts' ? 'active' : ''}`}
              onClick={() => updateUrlParams({ view: 'charts' }, false)}
            >
              <BarChart3 size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Recharts (Lazy)
            </button>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              dispatch(clearScreenerError());
              setReloadNonce((n) => n + 1);
            }}
            disabled={slice.status === 'loading'}
            title="Re-dispatch reactive RTK async thunk"
          >
            <RefreshCw size={14} /> Refresh
          </Button>

          <Button
            id="btn-market-tick"
            size="sm"
            variant="secondary"
            onClick={() => setMarketPulse((p) => p + 1)}
          >
            <Zap size={14} /> Market Pulse (#{marketPulse})
          </Button>
        </div>
      </div>

      {/* Live Reactive Async + React Profiler Telemetry HUD */}
      <section className="profiler-hud">
        <div>
          <div className="profiler-hud-label">RTK Thunk State</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)', fontSize: 14 }}>
            {slice.status.toUpperCase()}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Completed / Aborted</div>
          <div className="profiler-hud-val" style={{ color: 'var(--accent-primary)', fontSize: 15 }}>
            {slice.completedRequests} / {slice.cancelledRequests}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Last Commit</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {snap ? `${snap.lastActualMs.toFixed(1)} ms` : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Row Renders</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {screenerPerfTracker.rowRenders.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">Live DOM Nodes</div>
          <div className="profiler-hud-val" style={{ color: 'var(--success-text)' }}>
            {snap ? snap.domNodes.toLocaleString() : '—'}
          </div>
        </div>
        <div>
          <div className="profiler-hud-label">URL Query</div>
          <div className="profiler-hud-val mono" style={{ color: 'var(--text-primary)', fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {location.search || '(default)'}
          </div>
        </div>
      </section>

      {slice.status === 'failed' && slice.error && (
        <ErrorBanner
          title="Reactive Screener API Error"
          message={slice.error}
          onRetry={() => {
            dispatch(clearScreenerError());
            setReloadNonce((n) => n + 1);
          }}
        />
      )}

      {isInitialLoading ? (
        <Card title="Loading 2,500 financial instruments via Redux Toolkit createAsyncThunk...">
          <div className="stack-sm">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={240} />
          </div>
        </Card>
      ) : (
        <Profiler id="FinRiskScreener" onRender={handleProfilerRender}>
          <ScreenerKpiBar summary={summary} watchlistSize={watchlist.size} />

          {subView === 'grid' ? (
            <>
              <Card>
                <div className="screener-toolbar">
                  <input
                    id="screener-search"
                    className="input"
                    type="search"
                    placeholder="Reactive search (?q=...) across 2,500 tickers, names, sectors..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  <select
                    className="select"
                    value={sectorFilter}
                    onChange={(e) => updateUrlParams({ sector: e.target.value }, false)}
                  >
                    <option value="all">All Sectors (10)</option>
                    {SCREENER_SECTORS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select"
                    value={sortBy}
                    onChange={(e) => updateUrlParams({ sort: e.target.value }, false)}
                  >
                    <option value="predictedRiskScore">Sort: Risk (Low → High)</option>
                    <option value="sharpeRatio">Sort: Sharpe (High → Low)</option>
                    <option value="price">Sort: Price (Low → High)</option>
                    <option value="changePct">Sort: 24h % (High → Low)</option>
                  </select>
                  <label className="row-gap" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    <span>Max R_pred: {maxRisk.toFixed(2)}</span>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={maxRisk}
                      onChange={(e) =>
                        updateUrlParams({ maxRisk: Number(e.target.value).toFixed(2) }, true)
                      }
                    />
                  </label>
                  <Button size="sm" variant="secondary" onClick={handleResetFilters}>
                    Reset
                  </Button>
                </div>

                <div className="row-between" style={{ marginTop: 8, fontSize: 11.5 }}>
                  <span className="muted">
                    Click <strong>XAI</strong> on any row to open dynamic route{' '}
                    <code className="mono">/screener/:instrumentId</code> with preserved filter state.
                  </span>
                  <div className="row-gap" style={{ gap: 6 }}>
                    {['KSPI', 'NVDA', 'KZBOND'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '3px 8px', fontSize: 11 }}
                        onClick={() =>
                          navigate(`/screener/${t}`, {
                            state: { fromSearch: location.search },
                          })
                        }
                      >
                        <ExternalLink size={11} /> /screener/{t}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>

              <VirtualizedScreenerGrid
                items={sortedAssets}
                watchlist={watchlist}
                selectedId={selectedAsset?.id ?? null}
                onToggleWatchlist={handleToggleWatchlist}
                onInspect={handleInspectAsset}
              />
            </>
          ) : (
            <Suspense
              fallback={
                <div className="lazy-fallback">
                  Loading deferred Recharts Analytics chunk...
                </div>
              }
            >
              <LazyScreenerChartsView instruments={sortedAssets} summary={summary} />
            </Suspense>
          )}
        </Profiler>
      )}

      {selectedAsset && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal-panel">
                <div className="lazy-fallback">Loading XAI Inspector chunk...</div>
              </div>
            </div>
          }
        >
          <LazyScreenerXaiModal asset={selectedAsset} onClose={handleCloseModal} />
        </Suspense>
      )}
    </div>
  );
}

export default ScreenerContainer;
