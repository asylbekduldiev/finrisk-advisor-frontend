export { RecommendationsContainer } from './components/RecommendationsContainer';
export {
  recommendationsReducer,
  fetchRecommendationsAsync,
  selectRecommendationsCount,
} from './model/recommendationsSlice';
export type {
  FinancialAsset,
  RecommendationAlgorithm,
  RecommendationEntry,
} from './model/types';
