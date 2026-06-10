/**
 * Season Store - Season progress state management
 *
 * Manages fixtures, standings, and match week advancement for the active season.
 * Actions integrate with the season engine for fixture generation and standings updates.
 */

import { create } from 'zustand';
import { Standing } from '@/types/game';
import { FixtureSchedule, MatchResult } from '@/types/engine';
import {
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
} from '@/engine';

// ─── State Types ────────────────────────────────────────────────────────────────

interface SeasonSummary {
  champion: Standing | null;
  topScorer: Standing | null;
  mostWins: Standing | null;
  bestDefense: Standing | null;
}

interface SeasonStoreState {
  /** Active season ID */
  seasonId: string | null;
  /** League season year */
  seasonYear: number | null;
  /** All fixtures for the season */
  fixtures: FixtureSchedule[];
  /** Current standings table */
  standings: Standing[];
  /** Current match week number */
  currentMatchWeek: number;
  /** Total number of match weeks in the season */
  totalMatchWeeks: number;
  /** Match weeks that have been completed */
  completedMatchWeeks: number[];
  /** Results from all completed matches this season */
  matchResults: MatchResult[];
  /** Whether the season is complete */
  isComplete: boolean;
  /** Season summary (only available when season is complete) */
  seasonSummary: SeasonSummary | null;
  /** Whether the season is being initialized */
  isLoading: boolean;
}

interface SeasonStoreActions {
  /** Initialize a new season with fixture generation */
  initializeSeason: (
    seasonId: string,
    year: number,
    clubIds: string[],
    startDate: Date,
    daysBetweenWeeks?: number,
    seed?: number
  ) => void;
  /** Record the result of a match and update standings */
  recordMatchResult: (result: MatchResult) => void;
  /** Process all results for a match week at once */
  processWeek: (results: MatchResult[]) => void;
  /** Advance to the next match week */
  advanceMatchWeek: () => void;
  /** Get the fixtures for a specific week */
  getWeekFixtures: (matchWeek: number) => FixtureSchedule | undefined;
  /** Get the fixtures for the current week */
  getCurrentWeekFixtures: () => FixtureSchedule | undefined;
  /** Reset the season state */
  resetSeason: () => void;
}

export type SeasonStore = SeasonStoreState & SeasonStoreActions;

// ─── Initial State ──────────────────────────────────────────────────────────────

const initialState: SeasonStoreState = {
  seasonId: null,
  seasonYear: null,
  fixtures: [],
  standings: [],
  currentMatchWeek: 1,
  totalMatchWeeks: 0,
  completedMatchWeeks: [],
  matchResults: [],
  isComplete: false,
  seasonSummary: null,
  isLoading: false,
};

// ─── Store ──────────────────────────────────────────────────────────────────────

export const useSeasonStore = create<SeasonStore>((set, get) => ({
  ...initialState,

  initializeSeason: (
    seasonId: string,
    year: number,
    clubIds: string[],
    startDate: Date,
    daysBetweenWeeks: number = 7,
    seed?: number
  ) => {
    set({ isLoading: true });

    const fixtures = generateFixtures(clubIds, seasonId, startDate, daysBetweenWeeks, seed);
    const standings = createInitialStandings(seasonId, clubIds);
    const totalMatchWeeks = calculateTotalMatchWeeks(clubIds.length);

    set({
      seasonId,
      seasonYear: year,
      fixtures,
      standings: sortStandings(standings),
      currentMatchWeek: 1,
      totalMatchWeeks,
      completedMatchWeeks: [],
      matchResults: [],
      isComplete: false,
      seasonSummary: null,
      isLoading: false,
    });
  },

  recordMatchResult: (result: MatchResult) => {
    const { standings, matchResults } = get();

    const updatedStandings = updateStandings(standings, result);
    const updatedResults = [...matchResults, result];

    set({
      standings: updatedStandings,
      matchResults: updatedResults,
    });
  },

  processWeek: (results: MatchResult[]) => {
    const { standings, matchResults, completedMatchWeeks, currentMatchWeek, totalMatchWeeks } = get();

    const updatedStandings = processMatchWeek(standings, results);
    const updatedResults = [...matchResults, ...results];
    const updatedCompletedWeeks = [...completedMatchWeeks, currentMatchWeek];
    const complete = isSeasonComplete(totalMatchWeeks, updatedCompletedWeeks);

    const updates: Partial<SeasonStoreState> = {
      standings: updatedStandings,
      matchResults: updatedResults,
      completedMatchWeeks: updatedCompletedWeeks,
      isComplete: complete,
    };

    if (complete) {
      updates.seasonSummary = getSeasonSummary(updatedStandings);
    }

    set(updates as SeasonStoreState);
  },

  advanceMatchWeek: () => {
    const { fixtures, completedMatchWeeks, totalMatchWeeks, standings } = get();

    const nextWeek = getCurrentMatchWeek(fixtures, completedMatchWeeks);
    const complete = isSeasonComplete(totalMatchWeeks, completedMatchWeeks);

    const updates: Partial<SeasonStoreState> = {
      currentMatchWeek: nextWeek,
      isComplete: complete,
    };

    if (complete) {
      updates.seasonSummary = getSeasonSummary(standings);
    }

    set(updates as SeasonStoreState);
  },

  getWeekFixtures: (matchWeek: number): FixtureSchedule | undefined => {
    const { fixtures } = get();
    return getFixturesForWeek(fixtures, matchWeek);
  },

  getCurrentWeekFixtures: (): FixtureSchedule | undefined => {
    const { fixtures, currentMatchWeek } = get();
    return getFixturesForWeek(fixtures, currentMatchWeek);
  },

  resetSeason: () => {
    set(initialState);
  },
}));
