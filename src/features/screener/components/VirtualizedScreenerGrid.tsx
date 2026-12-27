import { memo, useMemo } from 'react';
import { FixedSizeList, type ListChildComponentProps } from 'react-window';
import type { ScreenerInstrument } from '../model/types';
import { ScreenerRowView } from './ScreenerRowView';

interface RowContextData {
  items: ScreenerInstrument[];
  watchlist: Set<string>;
  selectedId: string | null;
  onToggleWatchlist: (id: string) => void;
  onInspect: (asset: ScreenerInstrument) => void;
}

const VirtualizedRowRenderer = memo(function VirtualizedRowRenderer({
  index,
  style,
  data,
}: ListChildComponentProps<RowContextData>) {
  const asset = data.items[index];
  return (
    <ScreenerRowView
      asset={asset}
      style={style}
      isWatchlisted={data.watchlist.has(asset.id)}
      isSelected={data.selectedId === asset.id}
      onToggleWatchlist={data.onToggleWatchlist}
      onInspect={data.onInspect}
    />
  );
});

interface VirtualizedScreenerGridProps {
  items: ScreenerInstrument[];
  watchlist: Set<string>;
  selectedId: string | null;
  onToggleWatchlist: (id: string) => void;
  onInspect: (asset: ScreenerInstrument) => void;
}

/**
 * Virtualizes large financial instrument lists with react-window FixedSizeList,
 * keeping live DOM node count constant inside the scrollable viewport.
 */
export const VirtualizedScreenerGrid = memo(function VirtualizedScreenerGrid({
  items,
  watchlist,
  selectedId,
  onToggleWatchlist,
  onInspect,
}: VirtualizedScreenerGridProps) {
  const itemData = useMemo<RowContextData>(
    () => ({
      items,
      watchlist,
      selectedId,
      onToggleWatchlist,
      onInspect,
    }),
    [items, watchlist, selectedId, onToggleWatchlist, onInspect],
  );

  return (
    <section className="screener-viewport-virt">
      <div className="screener-header-row">
        <div>Ticker</div>
        <div>Instrument Name</div>
        <div>Sector</div>
        <div>Price</div>
        <div>24h %</div>
        <div>R_pred</div>
        <div>Sharpe</div>
        <div>VaR 95%</div>
        <div>Actions</div>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          No financial instruments match your current filters.
        </div>
      ) : (
        <FixedSizeList
          height={520}
          width="100%"
          itemCount={items.length}
          itemSize={48}
          overscanCount={4}
          itemData={itemData}
          itemKey={(index, data) => data.items[index].id}
        >
          {VirtualizedRowRenderer}
        </FixedSizeList>
      )}
    </section>
  );
});
