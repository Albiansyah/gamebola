/**
 * Player Progression Engine
 *
 * Handles player growth and decline based on age, training, match performance,
 * and potential. Pure TypeScript, client-side compatible.
 */

import { Player } from '@/types/game';
import { PlayerGrowth, PlayerAttributeChanges, PlayerMatchPerformance } from '@/types/engine';
import { SeededRNG } from './rng';

// ─── Age-based growth curves ────────────────────────────────────────────────────

/**
 * Get the base growth rate multiplier for a player's age.
 * Young players grow faster, older players decline.
 */
function getAgeGrowthMultiplier(age: number): number {
  if (age < 17) return 1.5;   // Youth: rapid growth
  if (age < 19) return 1.3;   // Late youth: fast growth
  if (age < 21) return 1.1;   // Young: good growth
  if (age < 24) return 0.8;   // Early prime: moderate growth
  if (age < 28) return 0.3;   // Peak: minimal growth, maintain
  if (age < 30) return 0.0;   // Late prime: stable / slight decline
  if (age < 32) return -0.3;  // Early decline
  if (age < 34) return -0.6;  // Decline
  if (age < 36) return -1.0;  // Significant decline
  return -1.5;                 // Late career: rapid decline
}

/**
 * Get the decline profile for a player's age.
 * Different attributes decline at different rates.
 */
function getDeclineProfile(age: number): Partial<PlayerAttributeChanges> {
  if (age < 30) return {};

  // Physical attributes decline faster
  const physicalDecline = age >= 34 ? -2 : age >= 32 ? -1 : -0.5;
  const mentalDecline = age >= 35 ? -1 : 0;

  return {
    pace: physicalDecline * 1.5,     // Pace declines fastest
    physical: physicalDecline,
    stamina: physicalDecline * 1.2,
    shooting: mentalDecline,
    passing: mentalDecline * 0.5,    // Passing maintains longest
    dribbling: physicalDecline * 0.5,
    defending: mentalDecline * 0.3,  // Experience helps
    goalkeeping: mentalDecline * 0.3,
  };
}

// ─── Player Progression ─────────────────────────────────────────────────────────

/**
 * Calculate player attribute growth/decline for a season.
 * Factors: age, potential, training, match performance, morale.
 *
 * @param player - The player to progress
 * @param performances - Array of match performances during the period
 * @param trainingIntensity - 0-100 representing training focus
 * @param seed - Optional seed for deterministic results
 * @returns PlayerGrowth with attribute changes and new ratings
 */
export function calculatePlayerGrowth(
  player: Player,
  performances: PlayerMatchPerformance[] = [],
  trainingIntensity: number = 50,
  seed?: number
): PlayerGrowth {
  const rng = new SeededRNG(seed ?? Date.now());
  const age = getPlayerAge(player.dateOfBirth);
  const ageMultiplier = getAgeGrowthMultiplier(age);
  const declineProfile = getDeclineProfile(age);

  // Potential gap: how much room for growth
  const potentialGap = Math.max(0, player.potential - player.overallRating);

  // Match experience factor: more matches = better development
  const matchFactor = Math.min(1.0, performances.length / 30); // Caps at 30 matches

  // Performance factor: higher average rating = better growth
  const avgRating = performances.length > 0
    ? performances.reduce((sum, p) => sum + p.rating, 0) / performances.length
    : 6.0;
  const performanceFactor = (avgRating - 5.0) / 5.0; // -1 to +1

  // Training factor: 0 to 1
  const trainingFactor = trainingIntensity / 100;

  // Calculate base growth for each attribute
  const attributeChanges: PlayerAttributeChanges = {
    pace: calculateAttributeChange('pace', player.pace, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.pace ?? 0, rng),
    shooting: calculateAttributeChange('shooting', player.shooting, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.shooting ?? 0, rng),
    passing: calculateAttributeChange('passing', player.passing, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.passing ?? 0, rng),
    dribbling: calculateAttributeChange('dribbling', player.dribbling, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.dribbling ?? 0, rng),
    defending: calculateAttributeChange('defending', player.defending, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.defending ?? 0, rng),
    physical: calculateAttributeChange('physical', player.physical, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.physical ?? 0, rng),
    goalkeeping: calculateAttributeChange('goalkeeping', player.goalkeeping, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.goalkeeping ?? 0, rng),
    stamina: calculateAttributeChange('stamina', player.stamina, ageMultiplier, potentialGap, matchFactor, performanceFactor, trainingFactor, declineProfile.stamina ?? 0, rng),
  };

  // Calculate new overall rating
  const newAttributes = {
    pace: clampAttribute(player.pace + attributeChanges.pace),
    shooting: clampAttribute(player.shooting + attributeChanges.shooting),
    passing: clampAttribute(player.passing + attributeChanges.passing),
    dribbling: clampAttribute(player.dribbling + attributeChanges.dribbling),
    defending: clampAttribute(player.defending + attributeChanges.defending),
    physical: clampAttribute(player.physical + attributeChanges.physical),
    goalkeeping: clampAttribute(player.goalkeeping + attributeChanges.goalkeeping),
    stamina: clampAttribute(player.stamina + attributeChanges.stamina),
  };

  const newOverallRating = calculateOverallRating(newAttributes, player.position);
  const newMarketValue = estimateMarketValueChange(player, newOverallRating, age);

  return {
    playerId: player.id,
    attributeChanges,
    newOverallRating,
    newMarketValue,
  };
}

/**
 * Apply growth changes to a player, returning a new player object.
 */
export function applyPlayerGrowth(player: Player, growth: PlayerGrowth): Player {
  return {
    ...player,
    pace: clampAttribute(player.pace + (growth.attributeChanges.pace ?? 0)),
    shooting: clampAttribute(player.shooting + (growth.attributeChanges.shooting ?? 0)),
    passing: clampAttribute(player.passing + (growth.attributeChanges.passing ?? 0)),
    dribbling: clampAttribute(player.dribbling + (growth.attributeChanges.dribbling ?? 0)),
    defending: clampAttribute(player.defending + (growth.attributeChanges.defending ?? 0)),
    physical: clampAttribute(player.physical + (growth.attributeChanges.physical ?? 0)),
    goalkeeping: clampAttribute(player.goalkeeping + (growth.attributeChanges.goalkeeping ?? 0)),
    stamina: clampAttribute(player.stamina + (growth.attributeChanges.stamina ?? 0)),
    overallRating: growth.newOverallRating,
    marketValue: growth.newMarketValue,
    updatedAt: new Date(),
  };
}

// ─── Match Impact on Player ─────────────────────────────────────────────────────

/**
 * Update player fitness and morale after a match.
 */
export function updatePlayerPostMatch(
  player: Player,
  performance: PlayerMatchPerformance,
  teamWon: boolean
): Player {
  // Fitness decreases after match (based on minutes played)
  const fitnessLoss = (performance.minutesPlayed / 90) * 15; // Lose ~15 fitness per full match
  const newFitness = Math.max(20, player.fitness - fitnessLoss);

  // Morale changes based on performance and team result
  let moraleDelta = 0;
  if (teamWon) moraleDelta += 5;
  else moraleDelta -= 3;
  if (performance.goals > 0) moraleDelta += 5;
  if (performance.assists > 0) moraleDelta += 3;
  if (performance.redCards > 0) moraleDelta -= 10;
  if (performance.rating >= 7.5) moraleDelta += 3;
  if (performance.rating < 5.0) moraleDelta -= 5;

  const newMorale = Math.min(100, Math.max(0, player.morale + moraleDelta));

  return {
    ...player,
    fitness: Math.round(newFitness),
    morale: Math.round(newMorale),
    updatedAt: new Date(),
  };
}

/**
 * Recover player fitness over time (rest days).
 * @param days - Number of rest days
 */
export function recoverPlayerFitness(player: Player, days: number): Player {
  const recoveryRate = 5 + (player.stamina / 100) * 5; // 5-10 fitness per day based on stamina
  const recovery = days * recoveryRate;
  const newFitness = Math.min(100, player.fitness + recovery);

  return {
    ...player,
    fitness: Math.round(newFitness),
    updatedAt: new Date(),
  };
}

/**
 * Update player morale based on various factors.
 */
export function updatePlayerMorale(
  player: Player,
  factors: {
    isPlaying?: boolean;
    teamPerforming?: boolean;
    newContract?: boolean;
    droppedFromSquad?: boolean;
    transferListed?: boolean;
  }
): Player {
  let moraleDelta = 0;

  if (factors.isPlaying) moraleDelta += 2;
  if (factors.teamPerforming) moraleDelta += 1;
  if (factors.newContract) moraleDelta += 10;
  if (factors.droppedFromSquad) moraleDelta -= 8;
  if (factors.transferListed) moraleDelta -= 5;

  const newMorale = Math.min(100, Math.max(0, player.morale + moraleDelta));

  return {
    ...player,
    morale: Math.round(newMorale),
    updatedAt: new Date(),
  };
}

// ─── Internal helpers ───────────────────────────────────────────────────────────

function calculateAttributeChange(
  _attribute: string,
  currentValue: number,
  ageMultiplier: number,
  potentialGap: number,
  matchFactor: number,
  performanceFactor: number,
  trainingFactor: number,
  declineAmount: number,
  rng: SeededRNG
): number {
  // If in decline phase, apply decline
  if (ageMultiplier < 0) {
    const decline = declineAmount + rng.nextGaussian(0, 0.3);
    return Math.round(Math.min(0, decline) * 10) / 10;
  }

  // Growth calculation
  const baseGrowth = 0.5; // Maximum growth per attribute per period
  const potentialFactor = Math.min(1.0, potentialGap / 20); // More room = more growth

  const growth =
    baseGrowth *
    ageMultiplier *
    potentialFactor *
    (0.3 + matchFactor * 0.4 + trainingFactor * 0.3) *
    (1 + performanceFactor * 0.3);

  // Add randomness
  const randomized = growth + rng.nextGaussian(0, 0.2);

  // Cap at potential (don't grow beyond it via individual attributes)
  const maxGrowth = Math.max(0, 99 - currentValue);
  const finalGrowth = Math.min(randomized, maxGrowth);

  return Math.round(Math.max(0, finalGrowth) * 10) / 10;
}

function clampAttribute(value: number): number {
  return Math.min(99, Math.max(1, Math.round(value)));
}

/**
 * Calculate overall rating based on position-weighted attributes.
 */
function calculateOverallRating(
  attrs: {
    pace: number;
    shooting: number;
    passing: number;
    dribbling: number;
    defending: number;
    physical: number;
    goalkeeping: number;
    stamina: number;
  },
  position: string
): number {
  const weights = getPositionWeights(position);

  const weighted =
    attrs.pace * weights.pace +
    attrs.shooting * weights.shooting +
    attrs.passing * weights.passing +
    attrs.dribbling * weights.dribbling +
    attrs.defending * weights.defending +
    attrs.physical * weights.physical +
    attrs.goalkeeping * weights.goalkeeping +
    attrs.stamina * weights.stamina;

  const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
  return Math.round(weighted / totalWeight);
}

interface PositionWeights {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  goalkeeping: number;
  stamina: number;
}

function getPositionWeights(position: string): PositionWeights {
  const weights: Record<string, PositionWeights> = {
    GK: { pace: 0.5, shooting: 0.2, passing: 1.0, dribbling: 0.3, defending: 1.0, physical: 1.5, goalkeeping: 4.0, stamina: 0.8 },
    CB: { pace: 1.0, shooting: 0.3, passing: 1.2, dribbling: 0.5, defending: 3.5, physical: 2.0, goalkeeping: 0.0, stamina: 1.2 },
    LB: { pace: 2.0, shooting: 0.5, passing: 1.5, dribbling: 1.0, defending: 2.5, physical: 1.5, goalkeeping: 0.0, stamina: 1.5 },
    RB: { pace: 2.0, shooting: 0.5, passing: 1.5, dribbling: 1.0, defending: 2.5, physical: 1.5, goalkeeping: 0.0, stamina: 1.5 },
    CDM: { pace: 1.0, shooting: 0.8, passing: 2.0, dribbling: 1.0, defending: 2.5, physical: 2.0, goalkeeping: 0.0, stamina: 1.5 },
    CM: { pace: 1.2, shooting: 1.5, passing: 2.5, dribbling: 1.5, defending: 1.5, physical: 1.5, goalkeeping: 0.0, stamina: 1.8 },
    CAM: { pace: 1.5, shooting: 2.0, passing: 2.5, dribbling: 2.0, defending: 0.5, physical: 1.0, goalkeeping: 0.0, stamina: 1.2 },
    LM: { pace: 2.0, shooting: 1.5, passing: 2.0, dribbling: 2.0, defending: 1.0, physical: 1.0, goalkeeping: 0.0, stamina: 1.5 },
    RM: { pace: 2.0, shooting: 1.5, passing: 2.0, dribbling: 2.0, defending: 1.0, physical: 1.0, goalkeeping: 0.0, stamina: 1.5 },
    LW: { pace: 2.5, shooting: 2.0, passing: 1.5, dribbling: 2.5, defending: 0.3, physical: 1.0, goalkeeping: 0.0, stamina: 1.2 },
    RW: { pace: 2.5, shooting: 2.0, passing: 1.5, dribbling: 2.5, defending: 0.3, physical: 1.0, goalkeeping: 0.0, stamina: 1.2 },
    ST: { pace: 2.0, shooting: 3.0, passing: 1.0, dribbling: 2.0, defending: 0.2, physical: 1.5, goalkeeping: 0.0, stamina: 1.0 },
    CF: { pace: 1.8, shooting: 2.5, passing: 1.5, dribbling: 2.0, defending: 0.3, physical: 1.5, goalkeeping: 0.0, stamina: 1.2 },
  };

  return weights[position] ?? weights['CM'];
}

function estimateMarketValueChange(player: Player, newOverall: number, age: number): number {
  // Simple market value estimation based on new overall and age
  const ratingFactor = Math.pow(newOverall / 50, 3);
  let baseValue = ratingFactor * 1_000_000;

  // Age factor
  if (age < 21) baseValue *= 1.5;
  else if (age < 25) baseValue *= 1.2;
  else if (age < 28) baseValue *= 1.1;
  else if (age < 30) baseValue *= 0.9;
  else if (age < 33) baseValue *= 0.6;
  else baseValue *= 0.3;

  return Math.max(50_000, Math.round(baseValue / 10_000) * 10_000);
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

// ─── Youth Development ──────────────────────────────────────────────────────────

/**
 * Generate a youth player with random attributes within a given potential range.
 */
export function generateYouthPlayer(
  potential: number,
  position: string,
  seed?: number
): Partial<Player> {
  const rng = new SeededRNG(seed ?? Date.now());

  // Youth players start with attributes 30-60% of their potential
  const baseLevel = potential * rng.nextFloat(0.3, 0.6);

  const posWeights = getPositionWeights(position);
  const totalWeight = Object.values(posWeights).reduce((sum, w) => sum + w, 0);

  // Attributes are biased toward position weights
  const generateAttr = (weight: number): number => {
    const bias = weight / totalWeight;
    const attrBase = baseLevel * (0.7 + bias * 1.5);
    return clampAttribute(attrBase + rng.nextGaussian(0, 5));
  };

  const attrs = {
    pace: generateAttr(posWeights.pace),
    shooting: generateAttr(posWeights.shooting),
    passing: generateAttr(posWeights.passing),
    dribbling: generateAttr(posWeights.dribbling),
    defending: generateAttr(posWeights.defending),
    physical: generateAttr(posWeights.physical),
    goalkeeping: generateAttr(posWeights.goalkeeping),
    stamina: generateAttr(posWeights.stamina),
  };

  const overallRating = calculateOverallRating(attrs, position);

  return {
    ...attrs,
    position: position as Player['position'],
    potential,
    overallRating,
    morale: 70 + rng.nextInt(0, 20),
    fitness: 80 + rng.nextInt(0, 20),
    marketValue: Math.round((potential * 50_000) / 10_000) * 10_000,
  };
}
