import {
  createAsyncThunk,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import {
  domainEvents,
  type AsyncStatus,
  type DataOrigin,
  type RiskTolerance,
} from '@shared';
import { recommendationsApi } from '../api/recommendationsApi';
import type {
  RecommendationAlgorithm,
  RecommendationEntry,
  RecordInteractionInput,
} from './types';

export interface RecommendationsState {
  algorithm: RecommendationAlgorithm;
  algorithmLabel: string;
  items: RecommendationEntry[];
  cacheStatus: string;
  executionTimeMs: number | null;
  origin: DataOrigin | null;
  status: AsyncStatus;
  interactionStatus: AsyncStatus;
  error: string | null;
  currentRequestId: string | null;
  profileVersion: number;
}

const initialState: RecommendationsState = {
  algorithm: 'hybrid',
  algorithmLabel: 'Hybrid Risk-Aware Recommender (LSTM+GRU+TCN + IBCF)',
  items: [],
  cacheStatus: 'warm',
  executionTimeMs: null,
  origin: null,
  status: 'idle',
  interactionStatus: 'idle',
  error: null,
  currentRequestId: null,
  profileVersion: 0,
};

interface WithRecommendationsState {
  recommendations: RecommendationsState;
}

export const fetchRecommendationsAsync = createAsyncThunk(
  'recommendations/fetch',
  async (
    params: {
      algorithm: RecommendationAlgorithm;
      riskTolerance: RiskTolerance;
      preferredSectors: string[];
    },
    { signal, rejectWithValue },
  ) => {
    try {
      return await recommendationsApi.fetchRecommendations(
        params.algorithm,
        params.riskTolerance,
        params.preferredSectors,
        signal,
      );
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : 'Failed to load recommendations',
      );
    }
  },
);

export const recordInteractionAsync = createAsyncThunk(
  'recommendations/recordInteraction',
  async (
    input: RecordInteractionInput,
    { dispatch, signal, rejectWithValue },
  ) => {
    try {
      const result = await recommendationsApi.recordInteraction(input, signal);
      dispatch(
        domainEvents.interactionRecorded({
          assetId: input.asset.id,
          ticker: input.asset.ticker,
          assetName: input.asset.name,
          sector: input.asset.sector,
          interactionType: input.interactionType,
          ratingValue: input.ratingValue,
          portfolioAmountUsd: input.portfolioAmountUsd,
          predictedRiskScore: input.asset.riskMetrics.predictedRiskScore,
        }),
      );
      return result;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : 'Failed to record investor interaction',
      );
    }
  },
);

const recommendationsSlice = createSlice({
  name: 'recommendations',
  initialState,
  reducers: {
    setAlgorithm(state, action: PayloadAction<RecommendationAlgorithm>) {
      state.algorithm = action.payload;
    },
    clearRecommendationsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRecommendationsAsync.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchRecommendationsAsync.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.status = 'succeeded';
        state.algorithm = action.payload.algorithm;
        state.algorithmLabel = action.payload.algorithmLabel;
        state.items = action.payload.items;
        state.cacheStatus = action.payload.cacheStatus;
        state.executionTimeMs = action.payload.executionTimeMs;
        state.origin = action.payload.origin;
        state.currentRequestId = null;
      })
      .addCase(fetchRecommendationsAsync.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Unexpected recommendation error';
        state.currentRequestId = null;
      })
      .addCase(recordInteractionAsync.pending, (state) => {
        state.interactionStatus = 'loading';
        state.error = null;
      })
      .addCase(recordInteractionAsync.fulfilled, (state) => {
        state.interactionStatus = 'succeeded';
      })
      .addCase(recordInteractionAsync.rejected, (state, action) => {
        state.interactionStatus = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Unable to persist interaction';
      })
      // Decoupled reaction when investor updates risk tolerance in features/auth
      .addCase(domainEvents.riskProfileUpdated, (state) => {
        state.profileVersion += 1;
      });
  },
});

export const { setAlgorithm, clearRecommendationsError } =
  recommendationsSlice.actions;
export const recommendationsReducer = recommendationsSlice.reducer;

export const selectRecommendationsSlice = (state: WithRecommendationsState) =>
  state.recommendations;

export const selectRecommendationItems = (state: WithRecommendationsState) =>
  state.recommendations.items;

export const selectAvailableSectors = createSelector(
  [selectRecommendationItems],
  (items) => Array.from(new Set(items.map((item) => item.asset.sector))).sort(),
);

export const selectRecommendationsCount = createSelector(
  [selectRecommendationItems],
  (items) => items.length,
);
