import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Skeleton,
  formatRelativeTime,
  type AsyncStatus,
  type BadgeTone,
} from '@shared';
import type { AlertSeverity, NotificationItem } from '../model/types';

const SEVERITY_TONE: Record<AlertSeverity, BadgeTone> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
};

interface NotificationFeedViewProps {
  items: NotificationItem[];
  unreadOnly: boolean;
  status: AsyncStatus;
  error: string | null;
  onToggleFilter: (unreadOnly: boolean) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearRead: () => void;
  onRetry: () => void;
}

export function NotificationFeedView({
  items,
  unreadOnly,
  status,
  error,
  onToggleFilter,
  onMarkRead,
  onMarkAllRead,
  onClearRead,
  onRetry,
}: NotificationFeedViewProps) {
  const visibleItems = unreadOnly ? items.filter((item) => !item.read) : items;

  return (
    <Card
      title="Risk & Telemetry Audit Feed"
      subtitle="Aggregates cross-feature domain events via Redux extraReducers with zero direct feature imports."
      actions={
        <>
          <Button
            size="sm"
            variant={!unreadOnly ? 'primary' : 'secondary'}
            onClick={() => onToggleFilter(false)}
          >
            All ({items.length})
          </Button>
          <Button
            size="sm"
            variant={unreadOnly ? 'primary' : 'secondary'}
            onClick={() => onToggleFilter(true)}
          >
            Unread ({items.filter((i) => !i.read).length})
          </Button>
          <Button size="sm" variant="ghost" onClick={onMarkAllRead}>
            Mark All Read
          </Button>
          <Button size="sm" variant="ghost" onClick={onClearRead}>
            Clear Read
          </Button>
        </>
      }
    >
      <div className="stack-sm">
        {error && <ErrorBanner message={error} onRetry={onRetry} />}

        {status === 'loading' && items.length === 0 ? (
          <>
            <Skeleton height={66} />
            <Skeleton height={66} />
            <Skeleton height={66} />
          </>
        ) : visibleItems.length === 0 ? (
          <EmptyState
            title="No unread risk alerts"
            description="Allocate an asset, submit a rating, rebuild the CF cache, or update your Risk Tolerance to see real-time decoupled alerts appear."
          />
        ) : (
          visibleItems.map((item) => (
            <div
              key={item.id}
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                background: item.read
                  ? 'var(--bg-surface)'
                  : 'var(--bg-surface-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div className="stack-sm" style={{ gap: 4 }}>
                <div className="row-gap">
                  <Badge tone={SEVERITY_TONE[item.severity]}>
                    {item.sourceFeature}
                  </Badge>
                  <strong style={{ fontSize: 14 }}>{item.title}</strong>
                  {!item.read && <Badge tone="info">New</Badge>}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {item.body}
                </p>
                <span className="muted" style={{ fontSize: 12 }}>
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>

              {!item.read && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onMarkRead(item.id)}
                >
                  Mark Read
                </Button>
              )}
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
