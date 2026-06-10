// Client-side TypeScript interfaces mirroring the database models.
// These types are used throughout the application for type safety
// without depending on the Prisma generated client.

// ─── Enums ──────────────────────────────────────────────────────────────────────

export enum Position {
  GK = 'GK',
  CB = 'CB',
  LB = 'LB',
  RB = 'RB',
  CDM = 'CDM',
  CM = 'CM',
  CAM = 'CAM',
  LM = 'LM',
  RM = 'RM',
  LW = 'LW',
  RW = 'RW',
  ST = 'ST',
  CF = 'CF',
}

export enum Foot {
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
  BOTH = 'BOTH',
}

export enum ContractStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  TERMINATED = 'TERMINATED',
  FREE_AGENT = 'FREE_AGENT',
}

export enum MatchStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  POSTPONED = 'POSTPONED',
}

export enum TransferStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum ManagerRole {
  HEAD_COACH = 'HEAD_COACH',
  ASSISTANT_COACH = 'ASSISTANT_COACH',
  CARETAKER = 'CARETAKER',
}

export enum CompetitionType {
  LEAGUE = 'LEAGUE',
  CUP = 'CUP',
  FRIENDLY = 'FRIENDLY',
}

export enum TransferType {
  PERMANENT = 'PERMANENT',
  LOAN = 'LOAN',
  FREE = 'FREE',
  RELEASE = 'RELEASE',
}

// ─── Interfaces ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SaveGame {
  id: string;
  userId: string;
  name: string;
  currentDate: Date;
  currentSeason: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Club {
  id: string;
  saveGameId: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  reputation: number;
  budget: number;
  wageBudget: number;
  stadiumName: string | null;
  stadiumCapacity: number | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerAttributes {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  goalkeeping: number;
  stamina: number;
}

export interface Player {
  id: string;
  saveGameId: string;
  clubId: string | null;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  nationality: string;
  position: Position;
  secondPosition: Position | null;
  preferredFoot: Foot;
  contractStatus: ContractStatus;
  contractExpiry: Date | null;
  wage: number;
  marketValue: number;
  // Attributes
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  goalkeeping: number;
  stamina: number;
  morale: number;
  fitness: number;
  potential: number;
  overallRating: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface League {
  id: string;
  saveGameId: string;
  name: string;
  country: string;
  tier: number;
  competitionType: CompetitionType;
  reputation: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Season {
  id: string;
  saveGameId: string;
  leagueId: string;
  year: number;
  isActive: boolean;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Standing {
  id: string;
  seasonId: string;
  clubId: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Match {
  id: string;
  saveGameId: string;
  seasonId: string;
  homeClubId: string;
  awayClubId: string;
  matchDate: Date;
  status: MatchStatus;
  homeGoals: number | null;
  awayGoals: number | null;
  attendance: number | null;
  matchWeek: number;
  events: MatchEventData[] | null;
  stats: MatchStats | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transfer {
  id: string;
  saveGameId: string;
  playerId: string;
  fromClubId: string | null;
  toClubId: string | null;
  type: TransferType;
  fee: number;
  wage: number;
  status: TransferStatus;
  transferDate: Date;
  loanEndDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ManagerCareer {
  id: string;
  saveGameId: string;
  clubId: string;
  name: string;
  role: ManagerRole;
  startDate: Date;
  endDate: Date | null;
  isPlayer: boolean;
  reputation: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerCareer {
  id: string;
  saveGameId: string;
  playerId: string;
  seasonYear: number;
  clubName: string;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  avgRating: number;
  createdAt: Date;
  updatedAt: Date;
}

// ─── JSON field types (stored in Match.events and Match.stats) ──────────────────

export interface MatchEventData {
  minute: number;
  type: 'goal' | 'assist' | 'yellow_card' | 'red_card' | 'substitution' | 'injury';
  playerId: string;
  playerName: string;
  clubId: string;
  details?: string;
}

export interface MatchStats {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}
