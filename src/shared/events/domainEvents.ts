import { createAction } from '@reduxjs/toolkit';
import type { RiskTolerance } from '../types/common';

export interface InteractionRecordedEvent {
  assetId: string;
  ticker: string;
  assetName: string;
  sector: string;
  interactionType: 'rating' | 'portfolio_add' | 'watchlist' | 'view';
  ratingValue?: number;
  portfolioAmountUsd?: number;
  predictedRiskScore: number;
}

export interface RiskProfileUpdatedEvent {
  fullName: string;
  riskTolerance: RiskTolerance;
  investmentBudget: number;
  preferredSectors: string[];
}

export interface CacheRebuiltEvent {
  totalInteractionCells: number;
  cachedItemPairs: number;
}

/**
 * Decoupled domain events allow independent vertical feature slices
 * to react via Redux Toolkit extraReducers without direct feature-to-feature imports.
 */
export const domainEvents = {
  interactionRecorded: createAction<InteractionRecordedEvent>(
    'domain/interactionRecorded',
  ),
  riskProfileUpdated: createAction<RiskProfileUpdatedEvent>(
    'domain/riskProfileUpdated',
  ),
  cacheRebuilt: createAction<CacheRebuiltEvent>('domain/cacheRebuilt'),
};
