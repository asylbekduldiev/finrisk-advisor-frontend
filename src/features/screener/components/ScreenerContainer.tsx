import {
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
import { BarChart3, RefreshCw, Table2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Skeleton,
  useDebounce,
} from '@shared';
import { SCREENER_SECTORS } from '../model/generateDataset';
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
 * Production Market & Risk Screener.
 * Supports URL-synchronized filtering, debounced reactive API queries with
 * AbortController cancellation, virtualized scrolling, and lazy sector analytics.
 */
export function ScreenerContainer() {
  const dispatch = useDispatch<AnyDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const slice = useSelector(selectScreenerSlice);

  const urlQuery = searchParams.get('q') ?? '';
  const sectorFilter = searchParams.get('sector') ?? 'all';
  const maxRisk = parseMaxRisk(searchParams.get('maxRisk'));
  const sortBy = parseSortKey(searchParams.get('sort'));
  const subView: SubView = searchParams.get('view') === 'charts' ? 'charts' : 'grid';

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [watchlist, setWatchlist] = useState<Set<string>>(
    () => new Set(['inst-0001', 'inst-0003']),
  );
  const [selectedAsset, setSelectedAsset] = useState<ScreenerInstrument | null>(
    null,
  );

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  const debouncedQuery = useDebounce(searchInput, 220);

  const updateUrlParams = useCallback(
    (patch: Record<string, string | null>, replace = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (
              !v ||
              v === 'all' ||
              (k === 'maxRisk' && Number(v) >= 0.999) ||
              (k === 'sort' && v === 'predictedRiskScore') ||
              (k === 'view' && v === 'grid')
            ) {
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

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed !== urlQuery) {
      updateUrlParams({ q: trimmed || null }, true);
    }
  }, [debouncedQuery, urlQuery, updateUrlParams]);

  useEffect(() => {
    const promise = dispatch(
      fetchScreenerByQuery({
        q: debouncedQuery,
        sector: sectorFilter,
        maxRisk,
        limit: 2500,
      }),
    );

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

  const summary = useMemo(
    () => computeScreenerSummary(sortedAssets),
    [sortedAssets],
  );

  const handleToggleWatchlist = useCallback((id: string) => {
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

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

  const isInitialLoading = slice.status === 'loading' && slice.items.length === 0;

  return (
    <div className="stack-md">
      <div className="row-between">
        <div>
          <div className="row-gap">
            <h1 style={{ margin: 0, fontSize: 21, letterSpacing: '-0.02em' }}>
              Market &amp; Risk Screener
            </h1>
            {slice.total > 0 && (
              <Badge tone="info">
                {slice.total.toLocaleString()} Global Instruments
              </Badge>
            )}
            {slice.status === 'loading' && slice.items.length > 0 && (
              <Badge tone="warning">Updating...</Badge>
            )}
          </div>
          <p className="muted" style={{ margin: '3px 0 0' }}>
            Screen equities, ETFs, and sovereign bonds by ensemble risk forecast and risk-adjusted return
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
              Instruments ({sortedAssets.length.toLocaleString()})
            </button>
            <button
              type="button"
              className={`segmented-btn ${subView === 'charts' ? 'active' : ''}`}
              onClick={() => updateUrlParams({ view: 'charts' }, false)}
            >
              <BarChart3 size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Sector Analytics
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
            title="Refresh market data"
          >
            <RefreshCw size={14} /> Refresh
          </Button>
        </div>
      </div>

      {slice.status === 'failed' && slice.error && (
        <ErrorBanner
          title="Unable to load market data"
          message={slice.error}
          onRetry={() => {
            dispatch(clearScreenerError());
            setReloadNonce((n) => n + 1);
          }}
        />
      )}

      {isInitialLoading ? (
        <Card title="Loading market instruments...">
          <div className="stack-sm">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={240} />
          </div>
        </Card>
      ) : (
        <>
          <ScreenerKpiBar summary={summary} watchlistSize={watchlist.size} />

          {subView === 'grid' ? (
            <>
              <Card>
                <div className="screener-toolbar">
                  <input
                    id="screener-search"
                    className="input"
                    type="search"
                    placeholder="Search by ticker, company, or sector..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  <select
                    className="select"
                    value={sectorFilter}
                    onChange={(e) => updateUrlParams({ sector: e.target.value }, false)}
                  >
                    <option value="all">All Sectors</option>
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
              fallback={<div className="lazy-fallback">Loading analytics...</div>}
            >
              <LazyScreenerChartsView instruments={sortedAssets} summary={summary} />
            </Suspense>
          )}
        </>
      )}

      {selectedAsset && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal-panel">
                <div className="lazy-fallback">Loading instrument details...</div>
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
