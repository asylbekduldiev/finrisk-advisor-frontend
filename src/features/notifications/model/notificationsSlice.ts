import {
  createAsyncThunk,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import {
  RISK_CEILINGS,
  domainEvents,
  formatCurrency,
  type AsyncStatus,
} from '@shared';
import { notificationsApi } from '../api/notificationsApi';
import type { AlertPreferences, NotificationItem } from './types';

export interface NotificationsState {
  items: NotificationItem[];
  preferences: AlertPreferences;
  status: AsyncStatus;
  error: string | null;
}

const initialState: NotificationsState = {
  items: [],
  preferences: {
    riskCeilingAlerts: true,
    portfolioActionAlerts: true,
    cfCacheTelemetryAlerts: true,
  },
  status: 'idle',
  error: null,
};

interface WithNotificationsState {
  notifications: NotificationsState;
}

export const fetchNotifications = createAsyncThunk(
  'notifications/fetchInitial',
  async (_, { signal, rejectWithValue }) => {
    try {
      return await notificationsApi.fetchHistoryAlerts(signal);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to load alerts',
      );
    }
  },
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    markNotificationRead(state, action: PayloadAction<string>) {
      const target = state.items.find((item) => item.id === action.payload);
      if (target) target.read = true;
    },
    markAllNotificationsRead(state) {
      for (const item of state.items) item.read = true;
    },
    clearReadNotifications(state) {
      state.items = state.items.filter((item) => !item.read);
    },
    togglePreference(state, action: PayloadAction<keyof AlertPreferences>) {
      state.preferences[action.payload] = !state.preferences[action.payload];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const existingIds = new Set(state.items.map((item) => item.id));
        state.items = [
          ...state.items,
          ...action.payload.filter((item) => !existingIds.has(item.id)),
        ];
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.status = 'failed';
        state.error =
          (action.payload as string | undefined) ??
          action.error.message ??
          'Unable to load notifications';
      })
      .addCase(domainEvents.interactionRecorded, (state, action) => {
        if (!state.preferences.portfolioActionAlerts) return;
        const p = action.payload;
        const isAlloc = p.interactionType === 'portfolio_add';
        state.items.unshift({
          id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title: isAlloc
            ? `Portfolio Allocation: ${p.ticker}`
            : `Investor Rating Logged: ${p.ticker}`,
          body: isAlloc
            ? `Allocated ${formatCurrency(p.portfolioAmountUsd ?? 5000)} into ${p.assetName} (R_pred ${p.predictedRiskScore.toFixed(2)}).`
            : `Submitted ${p.ratingValue ?? 5}/5 rating for ${p.assetName} — CF matrix updated incrementally.`,
          sourceFeature: 'recommendations',
          severity: p.predictedRiskScore > 0.58 ? 'warning' : 'success',
          read: false,
          createdAt: new Date().toISOString(),
        });
      })
      .addCase(domainEvents.riskProfileUpdated, (state, action) => {
        if (!state.preferences.riskCeilingAlerts) return;
        const ceiling = RISK_CEILINGS[action.payload.riskTolerance];
        state.items.unshift({
          id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title: 'Fiduciary Risk Ceiling Recalibrated',
          body: `${action.payload.fullName} set tolerance to ${action.payload.riskTolerance.toUpperCase()} (R_pred ≤ ${ceiling.toFixed(2)}, budget ${formatCurrency(action.payload.investmentBudget)}).`,
          sourceFeature: 'auth',
          severity: 'info',
          read: false,
          createdAt: new Date().toISOString(),
        });
      })
      .addCase(domainEvents.cacheRebuilt, (state, action) => {
        if (!state.preferences.cfCacheTelemetryAlerts) return;
        state.items.unshift({
          id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title: 'CF Similarity Matrix Rebuilt',
          body: `Re-warmed ${action.payload.cachedItemPairs} item similarity pairs across ${action.payload.totalInteractionCells} interaction cells.`,
          sourceFeature: 'analytics',
          severity: 'success',
          read: false,
          createdAt: new Date().toISOString(),
        });
      })
      .addCase(domainEvents.workflowTaskCreated, (state, action) => {
        if (!state.preferences.portfolioActionAlerts) return;
        state.items.unshift({
          id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title: `New Research Task (${action.payload.ticker})`,
          body: `"${action.payload.title}" created in ${action.payload.projectTitle} (${action.payload.priority} priority).`,
          sourceFeature: 'projects',
          severity: action.payload.priority === 'high' ? 'warning' : 'info',
          read: false,
          createdAt: new Date().toISOString(),
        });
      })
      .addCase(domainEvents.workflowTaskStatusChanged, (state, action) => {
        if (!state.preferences.portfolioActionAlerts) return;
        state.items.unshift({
          id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title: `Workflow Updated (${action.payload.ticker})`,
          body: `"${action.payload.title}" moved from ${action.payload.previousStatus.replace('_', ' ')} to ${action.payload.nextStatus.replace('_', ' ')}.`,
          sourceFeature: 'projects',
          severity: action.payload.nextStatus === 'done' ? 'success' : 'info',
          read: false,
          createdAt: new Date().toISOString(),
        });
      });
  },
});

export const {
  markNotificationRead,
  markAllNotificationsRead,
  clearReadNotifications,
  togglePreference,
} = notificationsSlice.actions;

export const notificationsReducer = notificationsSlice.reducer;

export const selectNotificationsSlice = (state: WithNotificationsState) =>
  state.notifications;

export const selectUnreadNotificationsCount = createSelector(
  [selectNotificationsSlice],
  (slice) => slice.items.filter((item) => !item.read).length,
);
