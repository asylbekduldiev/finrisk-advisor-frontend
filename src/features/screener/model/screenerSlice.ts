import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AsyncStatus, DataOrigin } from '@shared';
import {
  fetchScreenerInstrumentById,
  fetchScreenerInstrumentsQuery,
  type ScreenerLoadResult,
  type ScreenerQueryParams,
} from '../api/screenerApi';
import type { ScreenerInstrument } from './types';

export interface ScreenerState {
  items: ScreenerInstrument[];
  total: number;
  status: AsyncStatus;
  error: string | null;
  origin: DataOrigin;
  sourceLabel: string;
  /** Tracks latest dispatched thunk requestId to guarantee race-free state updates */
  activeRequestId: string | null;
  completedRequests: number;
  cancelledRequests: number;
  lastQuerySummary: string;

  /** Dynamic detail route (/screener/:instrumentId) state */
  detailItem: ScreenerInstrument | null;
  detailStatus: AsyncStatus;
  detailError: string | null;
  detailOrigin: DataOrigin;
  activeDetailRequestId: string | null;
}

const initialState: ScreenerState = {
  items: [],
  total: 0,
  status: 'idle',
  error: null,
  origin: 'live',
  sourceLabel: 'Azure Cosmos DB for MongoDB',
  activeRequestId: null,
  completedRequests: 0,
  cancelledRequests: 0,
  lastQuerySummary: 'all (2,500)',

  detailItem: null,
  detailStatus: 'idle',
  detailError: null,
  detailOrigin: 'live',
  activeDetailRequestId: null,
};

/**
 * Reactive Redux Toolkit thunk integrated with URL query strings.
 * Uses RTK's built-in `thunkAPI.signal` so calling `promise.abort()` cancels
 * superseded in-flight HTTP requests (switchMap equivalent in React/RTK).
 */
export const fetchScreenerByQuery = createAsyncThunk<
  ScreenerLoadResult & { querySummary: string },
  ScreenerQueryParams,
  { rejectValue: string }
>('screener/fetchByQuery', async (params, { signal, rejectWithValue }) => {
  try {
    const result = await fetchScreenerInstrumentsQuery(params, signal);
    const parts: string[] = [];
    if (params.q?.trim()) parts.push(`q="${params.q.trim()}"`);
    if (params.sector && params.sector !== 'all') parts.push(`sector=${params.sector}`);
    if (typeof params.maxRisk === 'number' && params.maxRisk < 0.999) {
      parts.push(`maxRisk<=${params.maxRisk.toFixed(2)}`);
    }
    return {
      ...result,
      querySummary: parts.length > 0 ? parts.join(' · ') : 'all (2,500)',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    return rejectWithValue(
      err instanceof Error ? err.message : 'Failed to load financial instruments',
    );
  }
});

/**
 * Dynamic route thunk for `/screener/:instrumentId`.
 */
export const fetchInstrumentDetailAsync = createAsyncThunk<
  { item: ScreenerInstrument; origin: DataOrigin },
  string,
  { rejectValue: string }
>('screener/fetchDetail', async (instrumentId, { signal, rejectWithValue }) => {
  try {
    return await fetchScreenerInstrumentById(instrumentId, signal);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    return rejectWithValue(
      err instanceof Error ? err.message : `Unable to load instrument ${instrumentId}`,
    );
  }
});

const screenerSlice = createSlice({
  name: 'screener',
  initialState,
  reducers: {
    clearScreenerError(state) {
      state.error = null;
    },
    clearInstrumentDetail(state) {
      state.detailItem = null;
      state.detailStatus = 'idle';
      state.detailError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchScreenerByQuery.pending, (state, action) => {
        state.activeRequestId = action.meta.requestId;
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchScreenerByQuery.fulfilled, (state, action) => {
        // Race-condition guard: discard stale responses from superseded requests
        if (state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.origin = action.payload.origin;
        state.sourceLabel = action.payload.sourceLabel;
        state.lastQuerySummary = action.payload.querySummary;
        state.completedRequests += 1;
        state.status = 'succeeded';
        state.error = null;
      })
      .addCase(fetchScreenerByQuery.rejected, (state, action) => {
        // Aborted superseded requests are expected (switchMap semantics), not errors!
        if (action.meta.aborted || action.error.name === 'AbortError') {
          state.cancelledRequests += 1;
          return;
        }
        if (state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.status = 'failed';
        state.error =
          action.payload ?? action.error.message ?? 'Screener request failed';
      })
      .addCase(fetchInstrumentDetailAsync.pending, (state, action) => {
        state.activeDetailRequestId = action.meta.requestId;
        state.detailStatus = 'loading';
        state.detailError = null;
      })
      .addCase(fetchInstrumentDetailAsync.fulfilled, (state, action) => {
        if (state.activeDetailRequestId !== action.meta.requestId) {
          return;
        }
        state.detailItem = action.payload.item;
        state.detailOrigin = action.payload.origin;
        state.detailStatus = 'succeeded';
      })
      .addCase(fetchInstrumentDetailAsync.rejected, (state, action) => {
        if (action.meta.aborted || action.error.name === 'AbortError') {
          return;
        }
        if (state.activeDetailRequestId !== action.meta.requestId) {
          return;
        }
        state.detailStatus = 'failed';
        state.detailError =
          action.payload ?? action.error.message ?? 'Failed to load instrument';
      });
  },
});

export const { clearScreenerError, clearInstrumentDetail } = screenerSlice.actions;
export const screenerReducer = screenerSlice.reducer;

export const selectScreenerSlice = (state: unknown): ScreenerState =>
  (state as { screener: ScreenerState }).screener;
