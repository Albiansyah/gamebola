// Types used by the match simulation engine and game logic.

import { Position, MatchStatus } from './game';

// ─── Match Simulation ───────────────────────────────────────────────────────────

export interface SimulationConfig {
  /** Speed multiplier for simulation (1 = normal, 2 = fast, etc.) */
  speed: number;
  /** Whether to show detailed commentary */
  detailedCommentary: boolean;
  /** Random seed for reproducible results (optional) */
  seed?: number;
  /** Minutes per half */
  halfLength: number;
  /** Injury time range in minutes [min, max] */
  injuryTimeRange: [number, number];
}

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  speed: 1,
  detailedCommentary: true,
  halfLength: 45,
  injuryTimeRange: [1, 5],
};

export type MatchEventType =
  | 'goal'
  | 'assist'
  | 'yellow_card'
  | 'red_card'
  | 'substitution'
  | 'injury'
  | 'shot_on_target'
  | 'shot_off_target'
  | 'save'
  | 'corner'
  | 'free_kick'
  | 'penalty'
  | 'penalty_miss'
  | 'offside'
  | 'foul'
  | 'kickoff'
  | 'half_time'
  | 'full_time';

export interface MatchEvent {
  id: string;
  minute: number;
  addedTime?: number;
  type: MatchEventType;
  playerId: string;
  playerName: string;
  clubId: string;
  assistPlayerId?: string;
  assistPlayerName?: string;
  commentary?: string;
}

export interface TeamLineup {
  clubId: string;
  formation: Formation;
  startingXI: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface LineupPlayer {
  playerId: string;
  firstName: string;
  lastName: string;
  position: Position;
  assignedPosition: Position;
  overallRating: number;
  fitness: number;
  morale: number;
}

export type Formation =
  | '4-4-2'
  | '4-3-3'
  | '4-2-3-1'
  | '3-5-2'
  | '3-4-3'
  | '5-3-2'
  | '5-4-1'
  | '4-5-1'
  | '4-1-4-1';

export interface MatchState {
  matchId: string;
  status: MatchStatus;
  minute: number;
  addedTime: number;
  half: 1 | 2;
  homeScore: number;
  awayScore: number;
  homeLineup: TeamLineup;
  awayLineup: TeamLineup;
  events: MatchEvent[];
  homeStats: TeamMatchStats;
  awayStats: TeamMatchStats;
}

export interface TeamMatchStats {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  corners: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
  passes: number;
  passAccuracy: number;
  tackles: number;
  saves: number;
}

export interface MatchResult {
  matchId: string;
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  homeStats: TeamMatchStats;
  awayStats: TeamMatchStats;
  attendance: number;
  manOfTheMatch?: {
    playerId: string;
    playerName: string;
    rating: number;
  };
}

// ─── Tactics ────────────────────────────────────────────────────────────────────

export type TacticStyle = 'attacking' | 'balanced' | 'defensive' | 'counter_attack' | 'possession';
export type PressingIntensity = 'low' | 'medium' | 'high';
export type PassingStyle = 'short' | 'mixed' | 'long' | 'direct';
export type DefensiveLine = 'deep' | 'normal' | 'high';

export interface TacticSettings {
  style: TacticStyle;
  pressing: PressingIntensity;
  passing: PassingStyle;
  defensiveLine: DefensiveLine;
  tempo: number; // 1-100
  width: number; // 1-100
}

// ─── Player Rating / Performance ────────────────────────────────────────────────

export interface PlayerMatchPerformance {
  playerId: string;
  playerName: string;
  minutesPlayed: number;
  rating: number; // 1-10 scale
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  passes: number;
  passesCompleted: number;
  tackles: number;
  interceptions: number;
  saves: number;
  foulsCommitted: number;
  yellowCards: number;
  redCards: number;
}

// ─── Season Simulation ──────────────────────────────────────────────────────────

export interface FixtureSchedule {
  seasonId: string;
  matchWeek: number;
  fixtures: FixtureEntry[];
}

export interface FixtureEntry {
  homeClubId: string;
  awayClubId: string;
  matchDate: Date;
}

// ─── Transfer Engine ────────────────────────────────────────────────────────────

export interface TransferOffer {
  playerId: string;
  fromClubId: string | null;
  toClubId: string;
  fee: number;
  wage: number;
  contractYears: number;
  isLoan: boolean;
  loanEndDate?: Date;
}

export interface TransferEvaluation {
  offer: TransferOffer;
  playerValue: number;
  isAcceptable: boolean;
  reasonCode: TransferRejectReason | null;
  counterOffer?: Partial<TransferOffer>;
}

export type TransferRejectReason =
  | 'fee_too_low'
  | 'wage_too_low'
  | 'player_unhappy'
  | 'club_rejects'
  | 'squad_too_thin'
  | 'player_not_interested'
  | 'rival_club';

// ─── Player Development ─────────────────────────────────────────────────────────

export interface PlayerGrowth {
  playerId: string;
  attributeChanges: Partial<PlayerAttributeChanges>;
  newOverallRating: number;
  newMarketValue: number;
}

export interface PlayerAttributeChanges {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  goalkeeping: number;
  stamina: number;
}

// ─── Game State ─────────────────────────────────────────────────────────────────

export interface GameContext {
  saveGameId: string;
  currentDate: Date;
  currentSeason: number;
  managedClubId: string;
  managerName: string;
}

export interface GameAction {
  type: 'advance_day' | 'play_match' | 'make_transfer' | 'change_tactics' | 'train_player';
  payload: unknown;
}
