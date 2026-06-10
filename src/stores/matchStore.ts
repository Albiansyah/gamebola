/**
 * Match Store - Live match state management
 *
 * Manages the state of the currently active match including events,
 * scores, and statistics. Actions drive the match through the engine.
 */

import { create } from 'zustand';
import { MatchStatus } from '@/types/game';
import {
  MatchState,
  MatchResult,
  TeamLineup,
  TacticSettings,
  TeamMatchStats,
  PlayerMatchPerformance,
} from '@/types/engine';
import {
  simulateMatch,
  generatePlayerPerformances,
  DEFAULT_TACTICS,
} from '@/engine';

// ─── State Types ────────────────────────────────────────────────────────────────

interface MatchStoreState {
  /** The current live match state (null when no match is active) */
  currentMatch: MatchState | null;
  /** The final result of the last completed match */
  lastResult: MatchResult | null;
  /** Player performances from the last completed match */
  lastPerformances: PlayerMatchPerformance[];
  /** Whether a match simulation is currently running */
  isSimulating: boolean;
  /** Home team tactics for the current match */
  homeTactics: TacticSettings;
  /** Away team tactics for the current match */
  awayTactics: TacticSettings;
  /** Error message if simulation failed */
  error: string | null;
}

interface MatchStoreActions {
  /** Start a new match with given lineups and optional tactics */
  startMatch: (
    homeLineup: TeamLineup,
    awayLineup: TeamLineup,
    homeTactics?: TacticSettings,
    awayTactics?: TacticSettings,
    seed?: number
  ) => void;
  /** Simulate the entire match at once and store the result */
  simulateFullMatch: (
    homeLineup: TeamLineup,
    awayLineup: TeamLineup,
    homeTactics?: TacticSettings,
    awayTactics?: TacticSettings,
    seed?: number
  ) => MatchResult;
  /** Update home tactics (before or during a match) */
  setHomeTactics: (tactics: TacticSettings) => void;
  /** Update away tactics */
  setAwayTactics: (tactics: TacticSettings) => void;
  /** Complete the current match (finalize state) */
  completeMatch: () => void;
  /** Clear the current match state */
  resetMatch: () => void;
  /** Clear any errors */
  clearError: () => void;
}

export type MatchStore = MatchStoreState & MatchStoreActions;

// ─── Initial State ──────────────────────────────────────────────────────────────

const initialState: MatchStoreState = {
  currentMatch: null,
  lastResult: null,
  lastPerformances: [],
  isSimulating: false,
  homeTactics: DEFAULT_TACTICS,
  awayTactics: DEFAULT_TACTICS,
  error: null,
};

// ─── Store ──────────────────────────────────────────────────────────────────────

export const useMatchStore = create<MatchStore>((set, get) => ({
  ...initialState,

  startMatch: (
    homeLineup: TeamLineup,
    awayLineup: TeamLineup,
    homeTactics?: TacticSettings,
    awayTactics?: TacticSettings,
    seed?: number
  ) => {
    const tactics = {
      home: homeTactics ?? get().homeTactics,
      away: awayTactics ?? get().awayTactics,
    };

    const matchId = `match_${seed ?? Date.now()}`;

    const emptyStats: TeamMatchStats = {
      possession: 50,
      shots: 0,
      shotsOnTarget: 0,
      corners: 0,
      fouls: 0,
      yellowCards: 0,
      redCards: 0,
      passes: 0,
      passAccuracy: 0,
      tackles: 0,
      saves: 0,
    };

    const matchState: MatchState = {
      matchId,
      status: MatchStatus.IN_PROGRESS,
      minute: 0,
      addedTime: 0,
      half: 1,
      homeScore: 0,
      awayScore: 0,
      homeLineup,
      awayLineup,
      events: [],
      homeStats: { ...emptyStats },
      awayStats: { ...emptyStats },
    };

    set({
      currentMatch: matchState,
      lastResult: null,
      lastPerformances: [],
      isSimulating: true,
      homeTactics: tactics.home,
      awayTactics: tactics.away,
      error: null,
    });
  },

  simulateFullMatch: (
    homeLineup: TeamLineup,
    awayLineup: TeamLineup,
    homeTactics?: TacticSettings,
    awayTactics?: TacticSettings,
    seed?: number
  ): MatchResult => {
    const tactics = {
      home: homeTactics ?? get().homeTactics,
      away: awayTactics ?? get().awayTactics,
    };

    set({ isSimulating: true, error: null });

    try {
      const result = simulateMatch(
        homeLineup,
        awayLineup,
        tactics.home,
        tactics.away,
        { seed }
      );

      const performances = generatePlayerPerformances(result, homeLineup, awayLineup);

      // Build final match state from result
      const finalMatchState: MatchState = {
        matchId: result.matchId,
        status: MatchStatus.COMPLETED,
        minute: 90,
        addedTime: 0,
        half: 2,
        homeScore: result.homeGoals,
        awayScore: result.awayGoals,
        homeLineup,
        awayLineup,
        events: result.events,
        homeStats: result.homeStats,
        awayStats: result.awayStats,
      };

      set({
        currentMatch: finalMatchState,
        lastResult: result,
        lastPerformances: performances,
        isSimulating: false,
      });

      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Match simulation failed';
      set({ isSimulating: false, error: message });
      throw err;
    }
  },

  setHomeTactics: (tactics: TacticSettings) => {
    set({ homeTactics: tactics });
  },

  setAwayTactics: (tactics: TacticSettings) => {
    set({ awayTactics: tactics });
  },

  completeMatch: () => {
    const { currentMatch } = get();
    if (!currentMatch) return;

    set({
      currentMatch: {
        ...currentMatch,
        status: MatchStatus.COMPLETED,
      },
      isSimulating: false,
    });
  },

  resetMatch: () => {
    set(initialState);
  },

  clearError: () => {
    set({ error: null });
  },
}));
