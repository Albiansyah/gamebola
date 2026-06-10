/**
 * Career Store - Career-level state management
 *
 * Manages the overall career: managed club, squad, budget, game date,
 * transfers, and player progression. This is the top-level store that
 * coordinates the game lifecycle.
 */

import { create } from 'zustand';
import { Player, Club, Transfer, TransferStatus, TransferType } from '@/types/game';
import {
  TransferOffer,
  TransferEvaluation,
  TacticSettings,
  PlayerMatchPerformance,
  PlayerGrowth,
  GameContext,
} from '@/types/engine';
import {
  calculatePlayerValue,
  evaluateTransferOffer,
  getTransferWindows,
  isTransferWindowOpen,
  getCurrentTransferWindow,
  generateAITransferOffer,
  calculatePlayerGrowth,
  applyPlayerGrowth,
  updatePlayerPostMatch,
  recoverPlayerFitness,
  updatePlayerMorale,
  DEFAULT_TACTICS,
} from '@/engine';
import type { TransferWindow } from '@/engine';

// ─── State Types ────────────────────────────────────────────────────────────────

interface CareerStoreState {
  /** Core game context */
  gameContext: GameContext | null;
  /** The club managed by the player */
  managedClub: Club | null;
  /** All clubs in the league */
  clubs: Club[];
  /** Players in the managed club's squad */
  squad: Player[];
  /** All players in the game (all clubs) */
  allPlayers: Player[];
  /** Current game date */
  currentDate: Date;
  /** Current season year */
  currentSeason: number;
  /** Manager's name */
  managerName: string;
  /** Active tactics for the managed club */
  tactics: TacticSettings;
  /** Transfer history */
  transfers: Transfer[];
  /** Pending transfer offers (incoming and outgoing) */
  pendingOffers: TransferOffer[];
  /** Transfer windows for the current season */
  transferWindows: TransferWindow[];
  /** Whether a transfer window is currently open */
  isWindowOpen: boolean;
  /** Player growth records from last progression */
  playerGrowthRecords: PlayerGrowth[];
  /** Whether the career has been initialized */
  isInitialized: boolean;
}

interface CareerStoreActions {
  /** Initialize a new career */
  initializeCareer: (
    saveGameId: string,
    managerName: string,
    managedClubId: string,
    clubs: Club[],
    players: Player[],
    startDate: Date,
    startingSeason: number
  ) => void;
  /** Advance the game date by a number of days */
  advanceDate: (days: number) => void;
  /** Update the managed club's tactics */
  setTactics: (tactics: TacticSettings) => void;
  /** Update a player's state after a match */
  updatePlayerAfterMatch: (
    playerId: string,
    performance: PlayerMatchPerformance,
    teamWon: boolean
  ) => void;
  /** Recover fitness for all players (rest days) */
  recoverSquadFitness: (days: number) => void;
  /** Update a player's morale */
  updateMorale: (
    playerId: string,
    factors: {
      isPlaying?: boolean;
      teamPerforming?: boolean;
      newContract?: boolean;
      droppedFromSquad?: boolean;
      transferListed?: boolean;
    }
  ) => void;
  /** Apply end-of-season progression to all squad players */
  applySeasonProgression: (
    performances: Map<string, PlayerMatchPerformance[]>,
    trainingIntensity?: number,
    seed?: number
  ) => void;
  /** Submit a transfer offer to buy a player */
  submitTransferOffer: (offer: TransferOffer) => TransferEvaluation | null;
  /** Evaluate an incoming transfer offer for one of our players */
  evaluateIncomingOffer: (offer: TransferOffer) => TransferEvaluation | null;
  /** Complete a transfer (move player between clubs, update budgets) */
  completeTransfer: (offer: TransferOffer) => void;
  /** Reject an incoming offer */
  rejectOffer: (offer: TransferOffer) => void;
  /** Generate an AI transfer offer for a player */
  generateOffer: (playerId: string, buyingClubId: string, seed?: number) => TransferOffer | null;
  /** Update the managed club's budget */
  updateBudget: (amount: number) => void;
  /** Get a player by ID */
  getPlayer: (playerId: string) => Player | undefined;
  /** Get a club by ID */
  getClub: (clubId: string) => Club | undefined;
  /** Get squad for a specific club */
  getClubSquad: (clubId: string) => Player[];
  /** Check if transfer window is currently open */
  checkTransferWindow: () => boolean;
  /** Reset the career */
  resetCareer: () => void;
}

export type CareerStore = CareerStoreState & CareerStoreActions;

// ─── Initial State ──────────────────────────────────────────────────────────────

const initialState: CareerStoreState = {
  gameContext: null,
  managedClub: null,
  clubs: [],
  squad: [],
  allPlayers: [],
  currentDate: new Date(),
  currentSeason: 1,
  managerName: '',
  tactics: DEFAULT_TACTICS,
  transfers: [],
  pendingOffers: [],
  transferWindows: [],
  isWindowOpen: false,
  playerGrowthRecords: [],
  isInitialized: false,
};

// ─── Store ──────────────────────────────────────────────────────────────────────

export const useCareerStore = create<CareerStore>((set, get) => ({
  ...initialState,

  initializeCareer: (
    saveGameId: string,
    managerName: string,
    managedClubId: string,
    clubs: Club[],
    players: Player[],
    startDate: Date,
    startingSeason: number
  ) => {
    const managedClub = clubs.find((c) => c.id === managedClubId) ?? null;
    const squad = players.filter((p) => p.clubId === managedClubId);
    const transferWindows = getTransferWindows(startDate.getFullYear());
    const isWindowOpen = isTransferWindowOpen(startDate, transferWindows);

    const gameContext: GameContext = {
      saveGameId,
      currentDate: startDate,
      currentSeason: startingSeason,
      managedClubId,
      managerName,
    };

    set({
      gameContext,
      managedClub,
      clubs,
      squad,
      allPlayers: players,
      currentDate: startDate,
      currentSeason: startingSeason,
      managerName,
      tactics: DEFAULT_TACTICS,
      transfers: [],
      pendingOffers: [],
      transferWindows,
      isWindowOpen,
      playerGrowthRecords: [],
      isInitialized: true,
    });
  },

  advanceDate: (days: number) => {
    const { currentDate, transferWindows } = get();
    const newDate = new Date(currentDate.getTime() + days * 24 * 60 * 60 * 1000);
    const isWindowOpen = isTransferWindowOpen(newDate, transferWindows);

    set({
      currentDate: newDate,
      isWindowOpen,
    });

    // Update game context
    const { gameContext } = get();
    if (gameContext) {
      set({
        gameContext: { ...gameContext, currentDate: newDate },
      });
    }
  },

  setTactics: (tactics: TacticSettings) => {
    set({ tactics });
  },

  updatePlayerAfterMatch: (
    playerId: string,
    performance: PlayerMatchPerformance,
    teamWon: boolean
  ) => {
    const { squad, allPlayers } = get();

    const updatePlayer = (players: Player[]): Player[] =>
      players.map((p) => {
        if (p.id !== playerId) return p;
        return updatePlayerPostMatch(p, performance, teamWon);
      });

    set({
      squad: updatePlayer(squad),
      allPlayers: updatePlayer(allPlayers),
    });
  },

  recoverSquadFitness: (days: number) => {
    const { squad, allPlayers } = get();

    const recoverPlayers = (players: Player[], squadIds: Set<string>): Player[] =>
      players.map((p) => {
        if (!squadIds.has(p.id)) return p;
        return recoverPlayerFitness(p, days);
      });

    const squadIds = new Set(squad.map((p) => p.id));

    set({
      squad: squad.map((p) => recoverPlayerFitness(p, days)),
      allPlayers: recoverPlayers(allPlayers, squadIds),
    });
  },

  updateMorale: (playerId, factors) => {
    const { squad, allPlayers } = get();

    const updatePlayer = (players: Player[]): Player[] =>
      players.map((p) => {
        if (p.id !== playerId) return p;
        return updatePlayerMorale(p, factors);
      });

    set({
      squad: updatePlayer(squad),
      allPlayers: updatePlayer(allPlayers),
    });
  },

  applySeasonProgression: (
    performances: Map<string, PlayerMatchPerformance[]>,
    trainingIntensity: number = 50,
    seed?: number
  ) => {
    const { squad, allPlayers } = get();
    const growthRecords: PlayerGrowth[] = [];

    const progressPlayers = (players: Player[]): Player[] =>
      players.map((p) => {
        const playerPerfs = performances.get(p.id) ?? [];
        const growth = calculatePlayerGrowth(p, playerPerfs, trainingIntensity, seed);
        growthRecords.push(growth);
        return applyPlayerGrowth(p, growth);
      });

    const updatedSquad = progressPlayers(squad);

    // Also update allPlayers to keep them in sync
    const squadIds = new Set(squad.map((p) => p.id));
    const updatedAllPlayers = allPlayers.map((p) => {
      if (squadIds.has(p.id)) {
        return updatedSquad.find((sp) => sp.id === p.id) ?? p;
      }
      return p;
    });

    set({
      squad: updatedSquad,
      allPlayers: updatedAllPlayers,
      playerGrowthRecords: growthRecords,
    });
  },

  submitTransferOffer: (offer: TransferOffer): TransferEvaluation | null => {
    const { allPlayers, clubs, pendingOffers } = get();

    const player = allPlayers.find((p) => p.id === offer.playerId);
    if (!player) return null;

    const sellingClub = player.clubId
      ? clubs.find((c) => c.id === player.clubId) ?? null
      : null;
    const buyingClub = clubs.find((c) => c.id === offer.toClubId);
    if (!buyingClub) return null;

    const squadSize = allPlayers.filter((p) => p.clubId === player.clubId).length;

    const evaluation = evaluateTransferOffer(
      offer,
      player,
      sellingClub,
      buyingClub,
      squadSize
    );

    // Add to pending offers
    set({ pendingOffers: [...pendingOffers, offer] });

    return evaluation;
  },

  evaluateIncomingOffer: (offer: TransferOffer): TransferEvaluation | null => {
    const { squad, managedClub, clubs } = get();

    const player = squad.find((p) => p.id === offer.playerId);
    if (!player || !managedClub) return null;

    const buyingClub = clubs.find((c) => c.id === offer.toClubId);
    if (!buyingClub) return null;

    return evaluateTransferOffer(
      offer,
      player,
      managedClub,
      buyingClub,
      squad.length
    );
  },

  completeTransfer: (offer: TransferOffer) => {
    const { allPlayers, clubs, squad, managedClub, transfers, pendingOffers } = get();

    const player = allPlayers.find((p) => p.id === offer.playerId);
    if (!player) return;

    // Move player to new club
    const updatedPlayer: Player = {
      ...player,
      clubId: offer.toClubId,
      wage: offer.wage,
      contractExpiry: offer.loanEndDate ?? new Date(
        new Date().getFullYear() + offer.contractYears,
        new Date().getMonth(),
        new Date().getDate()
      ),
      marketValue: calculatePlayerValue({ ...player, clubId: offer.toClubId }),
      updatedAt: new Date(),
    };

    // Update all players list
    const updatedAllPlayers = allPlayers.map((p) =>
      p.id === offer.playerId ? updatedPlayer : p
    );

    // Update clubs budgets
    const updatedClubs = clubs.map((c) => {
      if (c.id === offer.fromClubId) {
        return { ...c, budget: c.budget + offer.fee, updatedAt: new Date() };
      }
      if (c.id === offer.toClubId) {
        return { ...c, budget: c.budget - offer.fee, updatedAt: new Date() };
      }
      return c;
    });

    // Update squad if relevant to managed club
    let updatedSquad = squad;
    if (managedClub) {
      if (offer.fromClubId === managedClub.id) {
        // Player leaving our club
        updatedSquad = squad.filter((p) => p.id !== offer.playerId);
      } else if (offer.toClubId === managedClub.id) {
        // Player joining our club
        updatedSquad = [...squad, updatedPlayer];
      }
    }

    // Update managed club reference
    const updatedManagedClub = managedClub
      ? updatedClubs.find((c) => c.id === managedClub.id) ?? managedClub
      : null;

    // Record transfer
    const transfer: Transfer = {
      id: `transfer_${Date.now()}_${offer.playerId}`,
      saveGameId: get().gameContext?.saveGameId ?? '',
      playerId: offer.playerId,
      fromClubId: offer.fromClubId,
      toClubId: offer.toClubId,
      type: offer.isLoan ? TransferType.LOAN : (offer.fee > 0 ? TransferType.PERMANENT : TransferType.FREE),
      fee: offer.fee,
      wage: offer.wage,
      status: TransferStatus.COMPLETED,
      transferDate: get().currentDate,
      loanEndDate: offer.loanEndDate ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Remove from pending offers
    const updatedPendingOffers = pendingOffers.filter(
      (o) => !(o.playerId === offer.playerId && o.toClubId === offer.toClubId)
    );

    set({
      allPlayers: updatedAllPlayers,
      clubs: updatedClubs,
      squad: updatedSquad,
      managedClub: updatedManagedClub,
      transfers: [...transfers, transfer],
      pendingOffers: updatedPendingOffers,
    });
  },

  rejectOffer: (offer: TransferOffer) => {
    const { pendingOffers } = get();
    set({
      pendingOffers: pendingOffers.filter(
        (o) => !(o.playerId === offer.playerId && o.toClubId === offer.toClubId)
      ),
    });
  },

  generateOffer: (playerId: string, buyingClubId: string, seed?: number): TransferOffer | null => {
    const { allPlayers, clubs } = get();

    const player = allPlayers.find((p) => p.id === playerId);
    if (!player) return null;

    const buyingClub = clubs.find((c) => c.id === buyingClubId);
    if (!buyingClub) return null;

    return generateAITransferOffer(player, buyingClub, seed);
  },

  updateBudget: (amount: number) => {
    const { managedClub, clubs } = get();
    if (!managedClub) return;

    const updatedClub = { ...managedClub, budget: managedClub.budget + amount, updatedAt: new Date() };
    const updatedClubs = clubs.map((c) => (c.id === managedClub.id ? updatedClub : c));

    set({
      managedClub: updatedClub,
      clubs: updatedClubs,
    });
  },

  getPlayer: (playerId: string): Player | undefined => {
    return get().allPlayers.find((p) => p.id === playerId);
  },

  getClub: (clubId: string): Club | undefined => {
    return get().clubs.find((c) => c.id === clubId);
  },

  getClubSquad: (clubId: string): Player[] => {
    return get().allPlayers.filter((p) => p.clubId === clubId);
  },

  checkTransferWindow: (): boolean => {
    const { currentDate, transferWindows } = get();
    const window = getCurrentTransferWindow(currentDate, transferWindows);
    const isOpen = window !== null;
    set({ isWindowOpen: isOpen });
    return isOpen;
  },

  resetCareer: () => {
    set(initialState);
  },
}));
