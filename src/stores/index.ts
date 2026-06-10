/**
 * Zustand Stores - Game State Management
 *
 * All stores are client-side compatible and work with Next.js App Router.
 * They hold live game data in memory and provide actions to mutate state
 * through the game engine.
 */

export { useMatchStore } from './matchStore';
export type { MatchStore } from './matchStore';

export { useSeasonStore } from './seasonStore';
export type { SeasonStore } from './seasonStore';

export { useCareerStore } from './careerStore';
export type { CareerStore } from './careerStore';
