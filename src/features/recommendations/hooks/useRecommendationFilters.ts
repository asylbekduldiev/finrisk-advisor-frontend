import { useMemo, useState } from 'react';
import { useDebounce } from '@shared';
import type { RecommendationEntry } from '../model/types';

export function useRecommendationFilters(items: RecommendationEntry[]) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [maxRiskFilter, setMaxRiskFilter] = useState<number>(1.0);
  const debouncedQuery = useDebounce(searchQuery, 240);

  const filteredItems = useMemo(() => {
    const normalized = debouncedQuery.trim().toLowerCase();
    return items.filter((entry) => {
      const { asset } = entry;
      const matchesSector =
        sectorFilter === 'all' || asset.sector === sectorFilter;
      const matchesRisk =
        asset.riskMetrics.predictedRiskScore <= maxRiskFilter + 0.001;
      const matchesQuery =
        normalized.length === 0 ||
        asset.ticker.toLowerCase().includes(normalized) ||
        asset.name.toLowerCase().includes(normalized) ||
        asset.sector.toLowerCase().includes(normalized) ||
        asset.tags.some((tag) => tag.toLowerCase().includes(normalized));

      return matchesSector && matchesRisk && matchesQuery;
    });
  }, [items, debouncedQuery, sectorFilter, maxRiskFilter]);

  return {
    searchQuery,
    setSearchQuery,
    sectorFilter,
    setSectorFilter,
    maxRiskFilter,
    setMaxRiskFilter,
    filteredItems,
  };
}
