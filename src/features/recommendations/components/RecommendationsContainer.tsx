import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import type { RiskTolerance } from '@shared';
import { useRecommendationFilters } from '../hooks/useRecommendationFilters';
import {
  clearRecommendationsError,
  fetchRecommendationsAsync,
  recordInteractionAsync,
  selectAvailableSectors,
  selectRecommendationItems,
  selectRecommendationsSlice,
  setAlgorithm,
} from '../model/recommendationsSlice';
import type { FinancialAsset, RecommendationAlgorithm } from '../model/types';
import { AssetXaiModal } from './AssetXaiModal';
import { RecommendationFeedView } from './RecommendationFeedView';

type AnyDispatch = ThunkDispatch<unknown, unknown, UnknownAction>;

interface RecommendationsContainerProps {
  riskTolerance: RiskTolerance;
  preferredSectors: string[];
}

/**
 * Smart Container for the Risk-Aware Recommendation Engine.
 * Accepts investor risk tolerance via props from AppShell so features/recommendations
 * maintains ZERO imports from features/auth.
 */
export function RecommendationsContainer({
  riskTolerance,
  preferredSectors,
}: RecommendationsContainerProps) {
  const dispatch = useDispatch<AnyDispatch>();
  const slice = useSelector(selectRecommendationsSlice);
  const items = useSelector(selectRecommendationItems);
  const sectors = useSelector(selectAvailableSectors);

  const [selectedAsset, setSelectedAsset] = useState<FinancialAsset | null>(
    null,
  );

  const {
    searchQuery,
    setSearchQuery,
    sectorFilter,
    setSectorFilter,
    maxRiskFilter,
    setMaxRiskFilter,
    filteredItems,
  } = useRecommendationFilters(items);

  useEffect(() => {
    const promise = dispatch(
      fetchRecommendationsAsync({
        algorithm: slice.algorithm,
        riskTolerance,
        preferredSectors,
      }),
    );
    return () => {
      promise.abort();
    };
  }, [
    dispatch,
    slice.algorithm,
    slice.profileVersion,
    riskTolerance,
    preferredSectors,
  ]);

  const handleSelectAlgorithm = useCallback(
    (algo: RecommendationAlgorithm) => {
      dispatch(setAlgorithm(algo));
    },
    [dispatch],
  );

  const handleRefresh = useCallback(() => {
    dispatch(clearRecommendationsError());
    dispatch(
      fetchRecommendationsAsync({
        algorithm: slice.algorithm,
        riskTolerance,
        preferredSectors,
      }),
    );
  }, [dispatch, slice.algorithm, riskTolerance, preferredSectors]);

  const handleRateAsset = useCallback(
    (asset: FinancialAsset, ratingValue: number) => {
      dispatch(
        recordInteractionAsync({
          asset,
          interactionType: 'rating',
          ratingValue,
        }),
      );
    },
    [dispatch],
  );

  const handleAllocateAsset = useCallback(
    async (asset: FinancialAsset, portfolioAmountUsd: number) => {
      const result = await dispatch(
        recordInteractionAsync({
          asset,
          interactionType: 'portfolio_add',
          portfolioAmountUsd,
        }),
      );
      if (recordInteractionAsync.fulfilled.match(result)) {
        setSelectedAsset(null);
      }
    },
    [dispatch],
  );

  return (
    <>
      <RecommendationFeedView
        algorithm={slice.algorithm}
        algorithmLabel={slice.algorithmLabel}
        riskTolerance={riskTolerance}
        items={filteredItems}
        sectors={sectors}
        searchQuery={searchQuery}
        sectorFilter={sectorFilter}
        maxRiskFilter={maxRiskFilter}
        cacheStatus={slice.cacheStatus}
        executionTimeMs={slice.executionTimeMs}
        origin={slice.origin}
        status={slice.status}
        interactionStatus={slice.interactionStatus}
        error={slice.error}
        onSelectAlgorithm={handleSelectAlgorithm}
        onSearchChange={setSearchQuery}
        onSectorChange={setSectorFilter}
        onMaxRiskChange={setMaxRiskFilter}
        onInspectAsset={setSelectedAsset}
        onRateAsset={handleRateAsset}
        onAllocateAsset={handleAllocateAsset}
        onRefresh={handleRefresh}
      />

      <AssetXaiModal
        asset={selectedAsset}
        submitting={slice.interactionStatus === 'loading'}
        onClose={() => setSelectedAsset(null)}
        onAddToPortfolio={handleAllocateAsset}
        onRateAsset={handleRateAsset}
      />
    </>
  );
}
