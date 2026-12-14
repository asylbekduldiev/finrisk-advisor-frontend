import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { useNetworkMode, useThemeActions, useThemeState } from '@shared';
import {
  clearReadNotifications,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectNotificationsSlice,
  togglePreference,
} from '../model/notificationsSlice';
import { NotificationFeedView } from './NotificationFeedView';
import { SettingsPanelView } from './SettingsPanelView';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

export function NotificationsContainer() {
  const dispatch = useDispatch<AnyDispatch>();
  const { items, preferences, status, error } = useSelector(
    selectNotificationsSlice,
  );
  const { theme, density } = useThemeState();
  const { setTheme, setDensity } = useThemeActions();
  const { networkMode, changeNetworkMode } = useNetworkMode();
  const [unreadOnly, setUnreadOnly] = useState(false);

  useEffect(() => {
    if (status === 'idle') {
      const promise = dispatch(fetchNotifications());
      return () => {
        promise.abort();
      };
    }
    return undefined;
  }, [dispatch, status]);

  const handleRetry = useCallback(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  return (
    <div className="grid-sidebar-split">
      <SettingsPanelView
        theme={theme}
        density={density}
        networkMode={networkMode}
        preferences={preferences}
        onSetTheme={setTheme}
        onSetDensity={setDensity}
        onChangeNetworkMode={changeNetworkMode}
        onTogglePreference={(key) => dispatch(togglePreference(key))}
      />

      <NotificationFeedView
        items={items}
        unreadOnly={unreadOnly}
        status={status}
        error={error}
        onToggleFilter={setUnreadOnly}
        onMarkRead={(id) => dispatch(markNotificationRead(id))}
        onMarkAllRead={() => dispatch(markAllNotificationsRead())}
        onClearRead={() => dispatch(clearReadNotifications())}
        onRetry={handleRetry}
      />
    </div>
  );
}
