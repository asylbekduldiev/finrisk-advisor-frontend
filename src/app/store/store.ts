import { configureStore } from '@reduxjs/toolkit';
import { analyticsReducer } from '@features/analytics';
import { notificationsReducer } from '@features/notifications';
import { recommendationsReducer } from '@features/recommendations';

export const store = configureStore({
  reducer: {
    recommendations: recommendationsReducer,
    analytics: analyticsReducer,
    notifications: notificationsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
