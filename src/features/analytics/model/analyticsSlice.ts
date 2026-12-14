import {
  createAsyncThunk,
  createSelector,
  createSlice,
} from '@reduxjs/toolkit';
import {
  RISK_CEILINGS,
  domainEvents,
  type AsyncStatus,
  type DataOrigin,
  type RiskTolerance,
} from '@shared';
import { analyticsApi } from '../api/analyticsApi';
import type { CfMatrixStats, PortfolioSummary } from './types';

export interface AnalyticsState {
  portfolio: PortfolioSummary | null;
  matrixStats: CfMatrixStats | null;
  origin: DataOrigin | null;
  lastSyncedAt: string | null;
  liveEventsApplied: number;
  status: AsyncStatus;
  rebuildStatus: AsyncStatus;
  error: string | null;
  currentRequestId: string | null;
}

const initialState: AnalyticsState = {
  portfolio: null,
  matrixStats: null,
  origin: null,
  lastSyncedAt: null,
  liveEventsApplied: 0,
  status: 'idle',
  rebuildStatus: 'idle',
  error: null,
  currentRequestId: null,
};

interface WithAnalyticsState {
  analytics: AnalyticsState;
}

export const fetchAnalyticsWorkspace = createAsyncThunk(
  'analytics/fetchWorkspace',
  async (
    params: { riskTolerance: RiskTolerance; investmentBudget: number },
    { signal, rejectWithValue },
  ) => {
    try {
      return await analyticsApi.fetchWorkspace(
        params.riskTolerance,
        params.investmentBudget,
        signal,
      );
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : 'Failed to load portfolio risk analytics',
      );
    }
  },
);

export const rebuildCfCacheAsync = createAsyncThunk(
  'analytics/rebuildCfCache',
  async (_, { dispatch, signal, rejectWithValue }) => {
    try {
      const stats = await analyticsApi.rebuildCfCache(signal);
      dispatch(
        domainEvents.cacheRebuilt({
          totalInteractionCells: stats.totalInteractionCells,
          cachedItemPairs: stats.cachedItemPairs,
        }),
      );
      return stats;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Cache rebuild failed',
      );
    }
  },
);

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAnalyticsWorkspace.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchAnalyticsWorkspace.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = 'succeeded';
        state.portfolio = action.payload.portfolio;
        state.matrixStats = action.payload.matrixStats;
        state.origin = action.payload.origin;
        state.lastSyncedAt = action.payload.lastSyncedAt;
        state.currentRequestId = null;
      })
      .addCase(fetchAnalyticsWorkspace.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Analytics error';
        state.currentRequestId = null;
      })
      .addCase(rebuildCfCacheAsync.pending, (state) => {
        state.rebuildStatus = 'loading';
        state.error = null;
      })
      .addCase(rebuildCfCacheAsync.fulfilled, (state, action) => {
        state.rebuildStatus = 'succeeded';
        state.matrixStats = action.payload;
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(rebuildCfCacheAsync.rejected, (state, action) => {
        state.rebuildStatus = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Failed to rebuild CF cache';
      })
      // Decoupled cross-feature reactivity: updates portfolio & matrix stats on recommendation interactions
      .addCase(domainEvents.interactionRecorded, (state, action) => {
        if (state.matrixStats) {
          state.matrixStats.totalInteractionCells += 1;
        }
        state.liveEventsApplied += 1;

        if (
          action.payload.interactionType === 'portfolio_add' &&
          state.portfolio
        ) {
          const addedUsd = action.payload.portfolioAmountUsd ?? 5000;
          const existing = state.portfolio.holdings.find(
            (h) => h.ticker === action.payload.ticker,
          );
          if (existing) {
            existing.totalAllocatedUsd += addedUsd;
            existing.shares = Number(
              (existing.totalAllocatedUsd / Math.max(1, existing.price)).toFixed(
                2,
              ),
            );
          } else {
            state.portfolio.holdings.push({
              assetId: action.payload.assetId,
              ticker: action.payload.ticker,
              name: action.payload.assetName,
              sector: action.payload.sector,
              category: 'stock',
              price: 100,
              shares: Number((addedUsd / 100).toFixed(2)),
              totalAllocatedUsd: addedUsd,
              predictedRiskScore: action.payload.predictedRiskScore,
              sharpeRatio: 1.5,
            });
          }

          state.portfolio.holdingsCount = state.portfolio.holdings.length;
          state.portfolio.totalInvestedUsd += addedUsd;
          state.portfolio.remainingCashUsd = Math.max(
            0,
            state.portfolio.investmentBudget - state.portfolio.totalInvestedUsd,
          );

          const weightedSum = state.portfolio.holdings.reduce(
            (acc, h) => acc + h.predictedRiskScore * h.totalAllocatedUsd,
            0,
          );
          state.portfolio.portfolioRiskScore =
            state.portfolio.totalInvestedUsd > 0
              ? Number(
                  (weightedSum / state.portfolio.totalInvestedUsd).toFixed(2),
                )
              : 0;
        }
      })
      .addCase(domainEvents.riskProfileUpdated, (state, action) => {
        if (!state.portfolio) return;
        state.portfolio.riskTolerance = action.payload.riskTolerance;
        state.portfolio.investmentBudget = action.payload.investmentBudget;
        state.portfolio.remainingCashUsd = Math.max(
          0,
          action.payload.investmentBudget - state.portfolio.totalInvestedUsd,
        );
        state.liveEventsApplied += 1;
      })
      .addCase(domainEvents.workflowTaskCreated, (state) => {
        state.liveEventsApplied += 1;
      })
      .addCase(domainEvents.workflowTaskStatusChanged, (state) => {
        state.liveEventsApplied += 1;
      });
  },
});

export const analyticsReducer = analyticsSlice.reducer;

export const selectAnalyticsSlice = (state: WithAnalyticsState) =>
  state.analytics;

export const selectPortfolioDerived = createSelector(
  [selectAnalyticsSlice],
  ({ portfolio }) => {
    if (!portfolio) return null;
    const ceiling = RISK_CEILINGS[portfolio.riskTolerance];
    const utilizationRatio =
      portfolio.investmentBudget > 0
        ? portfolio.totalInvestedUsd / portfolio.investmentBudget
        : 0;
    const withinCeiling = portfolio.portfolioRiskScore <= ceiling;

    const sectorTotals = new Map<string, number>();
    for (const h of portfolio.holdings) {
      sectorTotals.set(
        h.sector,
        (sectorTotals.get(h.sector) ?? 0) + h.totalAllocatedUsd,
      );
    }

    const sectorBreakdown = Array.from(sectorTotals.entries())
      .map(([sector, usd]) => ({
        sector,
        usd,
        sharePct:
          portfolio.totalInvestedUsd > 0
            ? (usd / portfolio.totalInvestedUsd) * 100
            : 0,
      }))
      .sort((a, b) => b.usd - a.usd);

    return {
      ceiling,
      utilizationRatio,
      withinCeiling,
      sectorBreakdown,
    };
  },
);
