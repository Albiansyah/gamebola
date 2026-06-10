/**
 * Game Engine - Core simulation logic
 *
 * All modules are pure TypeScript with no React/Next.js/Node.js dependencies.
 * Designed to run entirely client-side for instant calculations.
 */

// Random number generator
export { SeededRNG } from './rng';

// Match simulation
export {
  simulateMatch,
  generatePlayerPerformances,
  DEFAULT_TACTICS,
} from './match';

// Season management
export {
  generateFixtures,
  createInitialStandings,
  updateStandings,
  processMatchWeek,
  sortStandings,
  getCurrentMatchWeek,
  getFixturesForWeek,
  isSeasonComplete,
  calculateTotalMatchWeeks,
  getSeasonSummary,
} from './season';

// Transfer system
export {
  calculatePlayerValue,
  calculatePlayerWage,
  evaluateTransferOffer,
  evaluatePlayerInterest,
  getTransferWindows,
  isTransferWindowOpen,
  getCurrentTransferWindow,
  identifyTransferNeeds,
  generateAITransferOffer,
} from './transfer';
export type { TransferWindow } from './transfer';

// Player progression
export {
  calculatePlayerGrowth,
  applyPlayerGrowth,
  updatePlayerPostMatch,
  recoverPlayerFitness,
  updatePlayerMorale,
  generateYouthPlayer,
} from './player';
