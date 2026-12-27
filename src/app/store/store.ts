import { configureStore } from '@reduxjs/toolkit';
import { adminReducer } from '@features/admin';
import { analyticsReducer } from '@features/analytics';
import { notificationsReducer } from '@features/notifications';
import { projectsReducer } from '@features/projects';
import { recommendationsReducer } from '@features/recommendations';
import { screenerReducer } from '@features/screener';

export const store = configureStore({
  reducer: {
    recommendations: recommendationsReducer,
    projects: projectsReducer,
    analytics: analyticsReducer,
    notifications: notificationsReducer,
    screener: screenerReducer,
    admin: adminReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
