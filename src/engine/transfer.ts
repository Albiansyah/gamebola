/**
 * Transfer System Engine
 *
 * Handles player valuation, transfer offer evaluation, negotiation logic,
 * and transfer window management. Pure TypeScript, client-side compatible.
 */

import { Player, Club } from '@/types/game';
import {
  TransferOffer,
  TransferEvaluation,
  TransferRejectReason,
} from '@/types/engine';
import { SeededRNG } from './rng';

// ─── Player Valuation ───────────────────────────────────────────────────────────

/**
 * Calculate a player's market value based on attributes, age, potential, and contract status.
 * Returns value in currency units.
 */
export function calculatePlayerValue(player: Player): number {
  const age = getPlayerAge(player.dateOfBirth);

  // Base value from overall rating (exponential curve)
  const ratingFactor = Math.pow(player.overallRating / 50, 3); // Exponential scaling
  const baseValue = ratingFactor * 1_000_000;

  // Age modifier: peaks at 25-28, drops off after 30
  const ageMod = getAgeValueModifier(age);

  // Potential modifier: young players with high potential are worth more
  const potentialMod = getPotentialModifier(player.potential, player.overallRating, age);

  // Position modifier: attackers generally valued higher
  const positionMod = getPositionValueModifier(player.position);

  // Contract modifier: players closer to expiry are worth less
  const contractMod = getContractValueModifier(player.contractExpiry);

  const value = baseValue * ageMod * potentialMod * positionMod * contractMod;

  // Floor and round
  return Math.max(50_000, Math.round(value / 10_000) * 10_000);
}

/**
 * Calculate a reasonable wage for a player based on their attributes and value.
 */
export function calculatePlayerWage(player: Player): number {
  const value = calculatePlayerValue(player);
  // Wage is roughly 0.5-1.5% of value per week
  const weeklyWagePercent = 0.005 + (player.overallRating / 100) * 0.01;
  const weeklyWage = value * weeklyWagePercent;
  return Math.max(1_000, Math.round(weeklyWage / 500) * 500);
}

// ─── Transfer Offer Evaluation ──────────────────────────────────────────────────

/**
 * Evaluate a transfer offer from the perspective of the selling club.
 * Determines if the offer is acceptable, and if not, may suggest a counter-offer.
 */
export function evaluateTransferOffer(
  offer: TransferOffer,
  player: Player,
  sellingClub: Club | null,
  buyingClub: Club,
  squadSize: number,
  seed?: number
): TransferEvaluation {
  const rng = new SeededRNG(seed ?? Date.now());
  const playerValue = calculatePlayerValue(player);

  // Free agent - no club to evaluate
  if (!sellingClub) {
    return evaluateFreeAgentOffer(offer, player, playerValue);
  }

  // Check rejection reasons in priority order
  const rejectReason = checkRejectionReasons(
    offer,
    player,
    sellingClub,
    buyingClub,
    playerValue,
    squadSize,
    rng
  );

  if (rejectReason) {
    const evaluation: TransferEvaluation = {
      offer,
      playerValue,
      isAcceptable: false,
      reasonCode: rejectReason,
    };

    // Generate counter-offer for fixable issues
    if (rejectReason === 'fee_too_low') {
      evaluation.counterOffer = {
        fee: Math.round(playerValue * rng.nextFloat(1.1, 1.3)),
      };
    }

    return evaluation;
  }

  // Offer is acceptable
  return {
    offer,
    playerValue,
    isAcceptable: true,
    reasonCode: null,
  };
}

/**
 * Evaluate a transfer offer from the player's perspective.
 * Players consider wage, club reputation, and playing time prospects.
 */
export function evaluatePlayerInterest(
  offer: TransferOffer,
  player: Player,
  currentClub: Club | null,
  targetClub: Club,
  seed?: number
): { interested: boolean; reason?: TransferRejectReason } {
  const rng = new SeededRNG(seed ?? Date.now());

  // Wage must be acceptable (at least 80% of calculated fair wage)
  const fairWage = calculatePlayerWage(player);
  if (offer.wage < fairWage * 0.8) {
    return { interested: false, reason: 'wage_too_low' };
  }

  // Player considers club reputation
  if (currentClub && targetClub.reputation < currentClub.reputation * 0.6) {
    // Only move to a significantly lower club if wage is much higher
    if (offer.wage < player.wage * 1.5) {
      return { interested: false, reason: 'player_not_interested' };
    }
  }

  // Random factor for player mood/ambition
  if (player.morale > 70 && currentClub && rng.chance(0.2)) {
    return { interested: false, reason: 'player_not_interested' };
  }

  return { interested: true };
}

// ─── Helper functions ───────────────────────────────────────────────────────────

function evaluateFreeAgentOffer(
  offer: TransferOffer,
  player: Player,
  playerValue: number
): TransferEvaluation {
  // Free agents evaluate based on wage and contract length
  const fairWage = calculatePlayerWage(player);
  const isAcceptable = offer.wage >= fairWage * 0.7 && offer.contractYears >= 1;

  return {
    offer,
    playerValue,
    isAcceptable,
    reasonCode: isAcceptable ? null : 'wage_too_low',
  };
}

function checkRejectionReasons(
  offer: TransferOffer,
  player: Player,
  sellingClub: Club,
  _buyingClub: Club,
  playerValue: number,
  squadSize: number,
  rng: SeededRNG
): TransferRejectReason | null {
  // Fee too low: must be at least 80% of player value (with some randomness)
  const minimumAcceptableFee = playerValue * rng.nextFloat(0.75, 0.95);
  if (offer.fee < minimumAcceptableFee) {
    return 'fee_too_low';
  }

  // Squad too thin: don't sell if squad would be below 18
  if (squadSize <= 18) {
    return 'squad_too_thin';
  }

  // Key player protection: club less likely to sell high-rated players
  if (player.overallRating >= 80 && rng.chance(0.3)) {
    return 'club_rejects';
  }

  // Rival club: small random chance of blocking rival transfers
  if (rng.chance(0.05)) {
    return 'rival_club';
  }

  // Player unhappy factor
  if (player.morale < 30 && rng.chance(0.1)) {
    return 'player_unhappy';
  }

  // Budget considerations for selling club (they may not need money)
  if (sellingClub.budget > playerValue * 5 && rng.chance(0.15)) {
    return 'club_rejects';
  }

  return null;
}

function getPlayerAge(dateOfBirth: Date): number {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = today.getMonth() - dateOfBirth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  return age;
}

function getAgeValueModifier(age: number): number {
  if (age < 18) return 0.4;
  if (age < 21) return 0.7 + (age - 18) * 0.1;
  if (age < 25) return 1.0 + (age - 21) * 0.05;
  if (age <= 28) return 1.2;
  if (age <= 30) return 1.1 - (age - 28) * 0.1;
  if (age <= 33) return 0.9 - (age - 30) * 0.15;
  if (age <= 35) return 0.45 - (age - 33) * 0.1;
  return 0.2;
}

function getPotentialModifier(potential: number, current: number, age: number): number {
  const gap = potential - current;
  if (age > 28) return 1.0; // Potential matters less for older players

  // Young players with high potential get a big boost
  if (gap > 15 && age < 22) return 1.8;
  if (gap > 10 && age < 24) return 1.4;
  if (gap > 5) return 1.2;
  return 1.0;
}

function getPositionValueModifier(position: string): number {
  const modifiers: Record<string, number> = {
    ST: 1.2,
    CF: 1.15,
    LW: 1.1,
    RW: 1.1,
    CAM: 1.05,
    CM: 1.0,
    CDM: 0.95,
    LM: 0.95,
    RM: 0.95,
    LB: 0.85,
    RB: 0.85,
    CB: 0.9,
    GK: 0.75,
  };
  return modifiers[position] ?? 1.0;
}

function getContractValueModifier(contractExpiry: Date | null): number {
  if (!contractExpiry) return 0.5; // No contract info - assume low

  const now = new Date();
  const monthsRemaining =
    (contractExpiry.getFullYear() - now.getFullYear()) * 12 +
    (contractExpiry.getMonth() - now.getMonth());

  if (monthsRemaining <= 6) return 0.3; // About to expire
  if (monthsRemaining <= 12) return 0.6;
  if (monthsRemaining <= 24) return 0.85;
  return 1.0; // Long contract = full value
}

// ─── Transfer Window Logic ──────────────────────────────────────────────────────

export interface TransferWindow {
  type: 'summer' | 'winter';
  openDate: Date;
  closeDate: Date;
}

/**
 * Get transfer windows for a given season year.
 * Summer window: June 1 - August 31
 * Winter window: January 1 - January 31
 */
export function getTransferWindows(year: number): TransferWindow[] {
  return [
    {
      type: 'summer',
      openDate: new Date(year, 5, 1), // June 1
      closeDate: new Date(year, 7, 31), // August 31
    },
    {
      type: 'winter',
      openDate: new Date(year + 1, 0, 1), // January 1
      closeDate: new Date(year + 1, 0, 31), // January 31
    },
  ];
}

/**
 * Check if a date falls within an open transfer window.
 */
export function isTransferWindowOpen(date: Date, windows: TransferWindow[]): boolean {
  return windows.some(
    (w) => date >= w.openDate && date <= w.closeDate
  );
}

/**
 * Get the current transfer window (if open).
 */
export function getCurrentTransferWindow(
  date: Date,
  windows: TransferWindow[]
): TransferWindow | null {
  return windows.find((w) => date >= w.openDate && date <= w.closeDate) ?? null;
}

// ─── AI Transfer Decisions ──────────────────────────────────────────────────────

/**
 * Generate transfer targets for an AI-managed club.
 * Returns positions the club needs to strengthen.
 */
export function identifyTransferNeeds(
  squad: Player[],
  budget: number
): { position: string; priority: 'high' | 'medium' | 'low'; maxBudget: number }[] {
  const needs: { position: string; priority: 'high' | 'medium' | 'low'; maxBudget: number }[] = [];

  // Count players by position group
  const positionCounts: Record<string, number> = {};
  const positionQuality: Record<string, number> = {};

  for (const player of squad) {
    const group = getPositionGroup(player.position);
    positionCounts[group] = (positionCounts[group] ?? 0) + 1;
    positionQuality[group] = Math.max(positionQuality[group] ?? 0, player.overallRating);
  }

  // Minimum requirements per position group
  const minimums: Record<string, number> = {
    GK: 2,
    DEF: 5,
    MID: 5,
    ATT: 3,
  };

  for (const [group, min] of Object.entries(minimums)) {
    const count = positionCounts[group] ?? 0;
    const quality = positionQuality[group] ?? 0;

    if (count < min) {
      needs.push({
        position: group,
        priority: count < min - 1 ? 'high' : 'medium',
        maxBudget: Math.round(budget * 0.4),
      });
    } else if (quality < 65) {
      needs.push({
        position: group,
        priority: 'low',
        maxBudget: Math.round(budget * 0.25),
      });
    }
  }

  return needs;
}

function getPositionGroup(position: string): string {
  if (position === 'GK') return 'GK';
  if (['CB', 'LB', 'RB'].includes(position)) return 'DEF';
  if (['CDM', 'CM', 'CAM', 'LM', 'RM'].includes(position)) return 'MID';
  return 'ATT';
}

/**
 * Generate an AI transfer offer based on player value and club budget.
 */
export function generateAITransferOffer(
  player: Player,
  buyingClub: Club,
  seed?: number
): TransferOffer | null {
  const rng = new SeededRNG(seed ?? Date.now());
  const playerValue = calculatePlayerValue(player);

  // Don't bid if player is too expensive
  if (playerValue > buyingClub.budget * 0.6) {
    return null;
  }

  // Generate offer between 80-110% of value
  const offerFee = Math.round(playerValue * rng.nextFloat(0.8, 1.1));
  const offerWage = Math.round(calculatePlayerWage(player) * rng.nextFloat(0.9, 1.2));

  // Contract years based on age
  const age = getPlayerAge(player.dateOfBirth);
  let contractYears: number;
  if (age < 24) contractYears = rng.nextInt(3, 5);
  else if (age < 30) contractYears = rng.nextInt(2, 4);
  else contractYears = rng.nextInt(1, 2);

  return {
    playerId: player.id,
    fromClubId: player.clubId,
    toClubId: buyingClub.id,
    fee: offerFee,
    wage: offerWage,
    contractYears,
    isLoan: false,
  };
}
