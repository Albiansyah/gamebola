/**
 * Match Simulation Engine
 *
 * Simulates a football match minute by minute, generating events and statistics.
 * Deterministic given the same seed - produces identical results on replay.
 * Pure TypeScript - no React/Node.js dependencies.
 */

import { MatchStatus } from '@/types/game';
import {
  SimulationConfig,
  DEFAULT_SIMULATION_CONFIG,
  MatchEvent,
  MatchEventType,
  TeamLineup,
  LineupPlayer,
  MatchState,
  TeamMatchStats,
  MatchResult,
  TacticSettings,
  PlayerMatchPerformance,
} from '@/types/engine';
import { SeededRNG } from './rng';

// ─── Helper types ───────────────────────────────────────────────────────────────

interface TeamContext {
  lineup: TeamLineup;
  tactics: TacticSettings;
  teamStrength: number;
  attackStrength: number;
  defenseStrength: number;
  midfieldStrength: number;
}

// ─── Default Tactics ────────────────────────────────────────────────────────────

export const DEFAULT_TACTICS: TacticSettings = {
  style: 'balanced',
  pressing: 'medium',
  passing: 'mixed',
  defensiveLine: 'normal',
  tempo: 50,
  width: 50,
};

// ─── Main simulation function ───────────────────────────────────────────────────

/**
 * Simulate a complete match between two teams.
 * Returns a MatchResult with all events and statistics.
 */
export function simulateMatch(
  homeLineup: TeamLineup,
  awayLineup: TeamLineup,
  homeTactics: TacticSettings = DEFAULT_TACTICS,
  awayTactics: TacticSettings = DEFAULT_TACTICS,
  config: Partial<SimulationConfig> = {}
): MatchResult {
  const fullConfig: SimulationConfig = { ...DEFAULT_SIMULATION_CONFIG, ...config };
  const seed = fullConfig.seed ?? Date.now();
  const rng = new SeededRNG(seed);

  // Build team contexts
  const homeCtx = buildTeamContext(homeLineup, homeTactics);
  const awayCtx = buildTeamContext(awayLineup, awayTactics);

  // Initialize match state
  const state: MatchState = {
    matchId: `match_${seed}`,
    status: MatchStatus.IN_PROGRESS,
    minute: 0,
    addedTime: 0,
    half: 1,
    homeScore: 0,
    awayScore: 0,
    homeLineup,
    awayLineup,
    events: [],
    homeStats: createEmptyStats(),
    awayStats: createEmptyStats(),
  };

  // Performance trackers
  const homePerformances = initPerformances(homeLineup.startingXI);
  const awayPerformances = initPerformances(awayLineup.startingXI);

  // Kickoff event
  state.events.push(createEvent(1, 'kickoff', homeLineup.startingXI[0], homeLineup.clubId, rng));

  // Simulate first half
  const firstHalfInjuryTime = rng.nextInt(fullConfig.injuryTimeRange[0], fullConfig.injuryTimeRange[1]);
  simulateHalf(state, homeCtx, awayCtx, 1, fullConfig.halfLength + firstHalfInjuryTime, homePerformances, awayPerformances, rng);

  // Half time
  state.events.push(createEvent(45, 'half_time', homeLineup.startingXI[0], homeLineup.clubId, rng));
  state.half = 2;

  // Simulate second half
  const secondHalfInjuryTime = rng.nextInt(fullConfig.injuryTimeRange[0], fullConfig.injuryTimeRange[1]);
  simulateHalf(state, homeCtx, awayCtx, 46, 90 + secondHalfInjuryTime, homePerformances, awayPerformances, rng);

  // Full time
  state.events.push(createEvent(90, 'full_time', homeLineup.startingXI[0], homeLineup.clubId, rng));
  state.status = MatchStatus.COMPLETED;

  // Calculate final possession
  const totalPossession = state.homeStats.passes + state.awayStats.passes;
  if (totalPossession > 0) {
    state.homeStats.possession = Math.round((state.homeStats.passes / totalPossession) * 100);
    state.awayStats.possession = 100 - state.homeStats.possession;
  } else {
    state.homeStats.possession = 50;
    state.awayStats.possession = 50;
  }

  // Calculate pass accuracy
  state.homeStats.passAccuracy = calculatePassAccuracy(homeCtx, rng);
  state.awayStats.passAccuracy = calculatePassAccuracy(awayCtx, rng);

  // Determine man of the match
  const allPerformances = [...homePerformances, ...awayPerformances];
  const motm = determineManOfTheMatch(allPerformances, state);

  // Calculate attendance
  const attendance = calculateAttendance(homeCtx, rng);

  return {
    matchId: state.matchId,
    homeClubId: homeLineup.clubId,
    awayClubId: awayLineup.clubId,
    homeGoals: state.homeScore,
    awayGoals: state.awayScore,
    events: state.events,
    homeStats: state.homeStats,
    awayStats: state.awayStats,
    attendance,
    manOfTheMatch: motm
      ? { playerId: motm.playerId, playerName: motm.playerName, rating: motm.rating }
      : undefined,
  };
}

// ─── Half simulation ────────────────────────────────────────────────────────────

function simulateHalf(
  state: MatchState,
  homeCtx: TeamContext,
  awayCtx: TeamContext,
  startMinute: number,
  endMinute: number,
  homePerformances: PlayerMatchPerformance[],
  awayPerformances: PlayerMatchPerformance[],
  rng: SeededRNG
): void {
  for (let minute = startMinute; minute <= endMinute; minute++) {
    state.minute = minute;

    // Determine which team has the ball this minute (weighted by strength + tactics)
    const homePossChance = calculatePossessionChance(homeCtx, awayCtx);
    const homeHasBall = rng.chance(homePossChance);

    const attackingCtx = homeHasBall ? homeCtx : awayCtx;
    const defendingCtx = homeHasBall ? awayCtx : homeCtx;
    const attackingPerfs = homeHasBall ? homePerformances : awayPerformances;
    const defendingPerfs = homeHasBall ? awayPerformances : homePerformances;

    // Track passes
    if (homeHasBall) {
      state.homeStats.passes += rng.nextInt(3, 8);
    } else {
      state.awayStats.passes += rng.nextInt(3, 8);
    }

    // Simulate events for this minute
    simulateMinuteEvents(
      state,
      minute,
      attackingCtx,
      defendingCtx,
      attackingPerfs,
      defendingPerfs,
      homeHasBall,
      rng
    );
  }
}

function simulateMinuteEvents(
  state: MatchState,
  minute: number,
  attackingCtx: TeamContext,
  defendingCtx: TeamContext,
  attackingPerfs: PlayerMatchPerformance[],
  defendingPerfs: PlayerMatchPerformance[],
  isHome: boolean,
  rng: SeededRNG
): void {
  const stats = isHome ? state.homeStats : state.awayStats;
  const defStats = isHome ? state.awayStats : state.homeStats;

  // Shot chance based on attack vs defense
  const shotChance = calculateShotChance(attackingCtx, defendingCtx);
  if (rng.chance(shotChance)) {
    stats.shots++;

    const shooter = pickAttacker(attackingCtx, rng);
    const shooterPerf = attackingPerfs.find((p) => p.playerId === shooter.playerId);
    if (shooterPerf) shooterPerf.shots++;

    // On target?
    const onTargetChance = calculateOnTargetChance(shooter);
    if (rng.chance(onTargetChance)) {
      stats.shotsOnTarget++;
      if (shooterPerf) shooterPerf.shotsOnTarget++;

      // Goal or save?
      const goalChance = calculateGoalChance(shooter, defendingCtx);
      if (rng.chance(goalChance)) {
        // GOAL!
        if (isHome) state.homeScore++;
        else state.awayScore++;

        if (shooterPerf) shooterPerf.goals++;

        state.events.push(
          createEvent(minute, 'goal', shooter, attackingCtx.lineup.clubId, rng)
        );

        // Possible assist
        if (rng.chance(0.7)) {
          const assister = pickMidfielder(attackingCtx, rng);
          if (assister.playerId !== shooter.playerId) {
            const assisterPerf = attackingPerfs.find((p) => p.playerId === assister.playerId);
            if (assisterPerf) assisterPerf.assists++;
            const goalEvent = state.events[state.events.length - 1];
            goalEvent.assistPlayerId = assister.playerId;
            goalEvent.assistPlayerName = `${assister.firstName} ${assister.lastName}`;
          }
        }
      } else {
        // Save
        defStats.saves++;
        const goalkeeper = getGoalkeeper(defendingCtx);
        if (goalkeeper) {
          const gkPerf = defendingPerfs.find((p) => p.playerId === goalkeeper.playerId);
          if (gkPerf) gkPerf.saves++;
          state.events.push(
            createEvent(minute, 'save', goalkeeper, defendingCtx.lineup.clubId, rng)
          );
        }
      }
    } else {
      // Shot off target
      state.events.push(
        createEvent(minute, 'shot_off_target', shooter, attackingCtx.lineup.clubId, rng)
      );
    }
  }

  // Corner chance
  if (rng.chance(0.04)) {
    stats.corners++;
    state.events.push(
      createEvent(minute, 'corner', pickMidfielder(attackingCtx, rng), attackingCtx.lineup.clubId, rng)
    );
  }

  // Foul chance
  if (rng.chance(0.06)) {
    const fouler = pickDefender(defendingCtx, rng);
    defStats.fouls++;
    const foulerPerf = defendingPerfs.find((p) => p.playerId === fouler.playerId);
    if (foulerPerf) foulerPerf.foulsCommitted++;

    state.events.push(
      createEvent(minute, 'foul', fouler, defendingCtx.lineup.clubId, rng)
    );

    // Yellow card chance after foul
    if (rng.chance(0.2)) {
      defStats.yellowCards++;
      if (foulerPerf) foulerPerf.yellowCards++;
      state.events.push(
        createEvent(minute, 'yellow_card', fouler, defendingCtx.lineup.clubId, rng)
      );
    }

    // Red card (very rare on its own)
    if (rng.chance(0.02)) {
      defStats.redCards++;
      if (foulerPerf) foulerPerf.redCards++;
      state.events.push(
        createEvent(minute, 'red_card', fouler, defendingCtx.lineup.clubId, rng)
      );
    }

    // Free kick event
    state.events.push(
      createEvent(minute, 'free_kick', pickMidfielder(attackingCtx, rng), attackingCtx.lineup.clubId, rng)
    );
  }

  // Offside chance
  if (rng.chance(0.02)) {
    state.events.push(
      createEvent(minute, 'offside', pickAttacker(attackingCtx, rng), attackingCtx.lineup.clubId, rng)
    );
  }

  // Penalty chance (rare)
  if (rng.chance(0.005)) {
    const penaltyTaker = pickAttacker(attackingCtx, rng);
    state.events.push(
      createEvent(minute, 'penalty', penaltyTaker, attackingCtx.lineup.clubId, rng)
    );

    // Penalty conversion
    if (rng.chance(0.75)) {
      if (isHome) state.homeScore++;
      else state.awayScore++;
      const penPerf = attackingPerfs.find((p) => p.playerId === penaltyTaker.playerId);
      if (penPerf) penPerf.goals++;
      state.events.push(
        createEvent(minute, 'goal', penaltyTaker, attackingCtx.lineup.clubId, rng)
      );
    } else {
      state.events.push(
        createEvent(minute, 'penalty_miss', penaltyTaker, attackingCtx.lineup.clubId, rng)
      );
    }
  }

  // Injury (rare)
  if (rng.chance(0.003)) {
    const injuredPlayer = rng.pick(attackingCtx.lineup.startingXI);
    state.events.push(
      createEvent(minute, 'injury', injuredPlayer, attackingCtx.lineup.clubId, rng)
    );
  }

  // Tackle (defensive action)
  if (rng.chance(0.08)) {
    const tackler = pickDefender(defendingCtx, rng);
    const tacklerPerf = defendingPerfs.find((p) => p.playerId === tackler.playerId);
    if (tacklerPerf) tacklerPerf.tackles++;
    defStats.tackles++;
  }
}

// ─── Team analysis ──────────────────────────────────────────────────────────────

function buildTeamContext(lineup: TeamLineup, tactics: TacticSettings): TeamContext {
  const players = lineup.startingXI;
  const attackers = players.filter((p) => isAttacker(p));
  const midfielders = players.filter((p) => isMidfielder(p));
  const defenders = players.filter((p) => isDefender(p));
  const goalkeeper = players.filter((p) => p.assignedPosition === 'GK');

  const avgOverall = players.reduce((sum, p) => sum + p.overallRating, 0) / players.length;
  const avgFitness = players.reduce((sum, p) => sum + p.fitness, 0) / players.length;
  const avgMorale = players.reduce((sum, p) => sum + p.morale, 0) / players.length;

  const fitnessMultiplier = avgFitness / 100;
  const moraleMultiplier = 0.8 + (avgMorale / 100) * 0.4; // 0.8 - 1.2 range

  const attackStrength =
    (attackers.length > 0
      ? attackers.reduce((sum, p) => sum + p.overallRating, 0) / attackers.length
      : avgOverall) *
    fitnessMultiplier *
    moraleMultiplier;

  const midfieldStrength =
    (midfielders.length > 0
      ? midfielders.reduce((sum, p) => sum + p.overallRating, 0) / midfielders.length
      : avgOverall) *
    fitnessMultiplier *
    moraleMultiplier;

  const defenseStrength =
    ([...defenders, ...goalkeeper].length > 0
      ? [...defenders, ...goalkeeper].reduce((sum, p) => sum + p.overallRating, 0) /
        [...defenders, ...goalkeeper].length
      : avgOverall) *
    fitnessMultiplier *
    moraleMultiplier;

  // Apply tactic modifiers
  const tacticAttackMod = getTacticAttackModifier(tactics);
  const tacticDefenseMod = getTacticDefenseModifier(tactics);

  return {
    lineup,
    tactics,
    teamStrength: avgOverall * fitnessMultiplier * moraleMultiplier,
    attackStrength: attackStrength * tacticAttackMod,
    defenseStrength: defenseStrength * tacticDefenseMod,
    midfieldStrength,
  };
}

function getTacticAttackModifier(tactics: TacticSettings): number {
  const styleModifiers: Record<string, number> = {
    attacking: 1.25,
    balanced: 1.0,
    defensive: 0.75,
    counter_attack: 1.1,
    possession: 0.95,
  };
  const tempoMod = 0.9 + (tactics.tempo / 100) * 0.2; // 0.9 - 1.1
  return (styleModifiers[tactics.style] ?? 1.0) * tempoMod;
}

function getTacticDefenseModifier(tactics: TacticSettings): number {
  const styleModifiers: Record<string, number> = {
    attacking: 0.8,
    balanced: 1.0,
    defensive: 1.25,
    counter_attack: 1.1,
    possession: 1.05,
  };
  const lineModifiers: Record<string, number> = {
    deep: 1.15,
    normal: 1.0,
    high: 0.9,
  };
  return (styleModifiers[tactics.style] ?? 1.0) * (lineModifiers[tactics.defensiveLine] ?? 1.0);
}

// ─── Probability calculations ───────────────────────────────────────────────────

function calculatePossessionChance(homeCtx: TeamContext, awayCtx: TeamContext): number {
  const homeMidStrength = homeCtx.midfieldStrength;
  const awayMidStrength = awayCtx.midfieldStrength;
  // Home advantage adds a small boost
  const homeAdvantage = 1.05;
  const homePower = homeMidStrength * homeAdvantage;
  return homePower / (homePower + awayMidStrength);
}

function calculateShotChance(attackingCtx: TeamContext, defendingCtx: TeamContext): number {
  // Base shot chance per minute: ~0.12 (about 12 shots per game per team)
  const baseChance = 0.12;
  const attackRatio = attackingCtx.attackStrength / (defendingCtx.defenseStrength || 1);
  return Math.min(baseChance * attackRatio, 0.25); // Cap at 25% per minute
}

function calculateOnTargetChance(shooter: LineupPlayer): number {
  // Shooting attribute affects on-target percentage
  return 0.3 + (shooter.overallRating / 100) * 0.3; // 30-60% on target
}

function calculateGoalChance(shooter: LineupPlayer, defendingCtx: TeamContext): number {
  // Goal probability given shot on target
  const shooterSkill = shooter.overallRating / 100;
  const defenseQuality = defendingCtx.defenseStrength / 100;
  const baseConversion = 0.25; // ~25% of on-target shots score
  return baseConversion * (shooterSkill / (defenseQuality || 0.5));
}

function calculatePassAccuracy(ctx: TeamContext, rng: SeededRNG): number {
  const base = 70 + (ctx.midfieldStrength / 100) * 20; // 70-90%
  return Math.round(base + rng.nextFloat(-3, 3));
}

function calculateAttendance(homeCtx: TeamContext, rng: SeededRNG): number {
  // Base attendance relative to team strength (simulates stadium capacity filling)
  const baseCapacity = 20000 + homeCtx.teamStrength * 400;
  const fillRate = 0.7 + rng.nextFloat(0, 0.3);
  return Math.round(baseCapacity * fillRate);
}

// ─── Player selection helpers ───────────────────────────────────────────────────

function isAttacker(player: LineupPlayer): boolean {
  return ['ST', 'CF', 'LW', 'RW'].includes(player.assignedPosition);
}

function isMidfielder(player: LineupPlayer): boolean {
  return ['CM', 'CAM', 'CDM', 'LM', 'RM'].includes(player.assignedPosition);
}

function isDefender(player: LineupPlayer): boolean {
  return ['CB', 'LB', 'RB'].includes(player.assignedPosition);
}

function pickAttacker(ctx: TeamContext, rng: SeededRNG): LineupPlayer {
  const attackers = ctx.lineup.startingXI.filter((p) => isAttacker(p));
  if (attackers.length > 0) return rng.pick(attackers);
  // Fallback to midfielder
  const midfielders = ctx.lineup.startingXI.filter((p) => isMidfielder(p));
  if (midfielders.length > 0) return rng.pick(midfielders);
  return rng.pick(ctx.lineup.startingXI);
}

function pickMidfielder(ctx: TeamContext, rng: SeededRNG): LineupPlayer {
  const midfielders = ctx.lineup.startingXI.filter((p) => isMidfielder(p));
  if (midfielders.length > 0) return rng.pick(midfielders);
  return rng.pick(ctx.lineup.startingXI);
}

function pickDefender(ctx: TeamContext, rng: SeededRNG): LineupPlayer {
  const defenders = ctx.lineup.startingXI.filter((p) => isDefender(p));
  if (defenders.length > 0) return rng.pick(defenders);
  return rng.pick(ctx.lineup.startingXI);
}

function getGoalkeeper(ctx: TeamContext): LineupPlayer | undefined {
  return ctx.lineup.startingXI.find((p) => p.assignedPosition === 'GK');
}

// ─── Event creation ─────────────────────────────────────────────────────────────

function createEvent(
  minute: number,
  type: MatchEventType,
  player: LineupPlayer,
  clubId: string,
  rng: SeededRNG
): MatchEvent {
  return {
    id: `evt_${minute}_${type}_${rng.nextInt(1000, 9999)}`,
    minute,
    type,
    playerId: player.playerId,
    playerName: `${player.firstName} ${player.lastName}`,
    clubId,
    commentary: generateCommentary(type, player),
  };
}

function generateCommentary(type: MatchEventType, player: LineupPlayer): string {
  const name = `${player.firstName} ${player.lastName}`;
  switch (type) {
    case 'goal':
      return `GOAL! ${name} scores!`;
    case 'yellow_card':
      return `${name} is shown a yellow card.`;
    case 'red_card':
      return `${name} receives a red card and is sent off!`;
    case 'save':
      return `Great save by ${name}!`;
    case 'shot_on_target':
      return `${name} fires a shot on target.`;
    case 'shot_off_target':
      return `${name} shoots but it goes wide.`;
    case 'corner':
      return `Corner kick for ${name}'s team.`;
    case 'foul':
      return `Foul committed by ${name}.`;
    case 'free_kick':
      return `Free kick taken by ${name}.`;
    case 'penalty':
      return `Penalty awarded! ${name} steps up to take it.`;
    case 'penalty_miss':
      return `${name} misses the penalty!`;
    case 'offside':
      return `${name} is caught offside.`;
    case 'injury':
      return `${name} goes down injured.`;
    case 'substitution':
      return `Substitution: ${name} comes off.`;
    case 'kickoff':
      return `The match kicks off!`;
    case 'half_time':
      return `The referee blows for half time.`;
    case 'full_time':
      return `Full time! The match is over.`;
    default:
      return '';
  }
}

// ─── Stats & Performance ────────────────────────────────────────────────────────

function createEmptyStats(): TeamMatchStats {
  return {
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
}

function initPerformances(players: LineupPlayer[]): PlayerMatchPerformance[] {
  return players.map((p) => ({
    playerId: p.playerId,
    playerName: `${p.firstName} ${p.lastName}`,
    minutesPlayed: 90,
    rating: 6.0,
    goals: 0,
    assists: 0,
    shots: 0,
    shotsOnTarget: 0,
    passes: 0,
    passesCompleted: 0,
    tackles: 0,
    interceptions: 0,
    saves: 0,
    foulsCommitted: 0,
    yellowCards: 0,
    redCards: 0,
  }));
}

function determineManOfTheMatch(
  performances: PlayerMatchPerformance[],
  state: MatchState
): PlayerMatchPerformance | null {
  if (performances.length === 0) return null;

  // Calculate ratings
  const rated = performances.map((p) => {
    let rating = 6.0;
    rating += p.goals * 1.0;
    rating += p.assists * 0.5;
    rating += p.saves * 0.3;
    rating += p.tackles * 0.1;
    rating -= p.foulsCommitted * 0.1;
    rating -= p.yellowCards * 0.3;
    rating -= p.redCards * 1.5;

    // Winning team boost
    const isHome = state.homeLineup.startingXI.some((pl) => pl.playerId === p.playerId);
    if (isHome && state.homeScore > state.awayScore) rating += 0.3;
    if (!isHome && state.awayScore > state.homeScore) rating += 0.3;

    return { ...p, rating: Math.min(10, Math.max(1, parseFloat(rating.toFixed(1)))) };
  });

  rated.sort((a, b) => b.rating - a.rating);
  return rated[0];
}

/**
 * Generate player performances for a completed match.
 * Can be called after simulateMatch to get individual player stats.
 */
export function generatePlayerPerformances(
  result: MatchResult,
  homeLineup: TeamLineup,
  awayLineup: TeamLineup
): PlayerMatchPerformance[] {
  const allPlayers = [...homeLineup.startingXI, ...awayLineup.startingXI];
  const performances: PlayerMatchPerformance[] = allPlayers.map((p) => {
    const isHome = homeLineup.startingXI.some((pl) => pl.playerId === p.playerId);
    const goals = result.events.filter(
      (e) => e.type === 'goal' && e.playerId === p.playerId
    ).length;
    const assists = result.events.filter(
      (e) => e.type === 'goal' && e.assistPlayerId === p.playerId
    ).length;
    const yellowCards = result.events.filter(
      (e) => e.type === 'yellow_card' && e.playerId === p.playerId
    ).length;
    const redCards = result.events.filter(
      (e) => e.type === 'red_card' && e.playerId === p.playerId
    ).length;
    const saves = result.events.filter(
      (e) => e.type === 'save' && e.playerId === p.playerId
    ).length;

    let rating = 6.0;
    rating += goals * 1.0;
    rating += assists * 0.5;
    rating += saves * 0.3;
    rating -= yellowCards * 0.3;
    rating -= redCards * 1.5;

    // Winning team bonus
    if (isHome && result.homeGoals > result.awayGoals) rating += 0.3;
    if (!isHome && result.awayGoals > result.homeGoals) rating += 0.3;

    return {
      playerId: p.playerId,
      playerName: `${p.firstName} ${p.lastName}`,
      minutesPlayed: 90,
      rating: Math.min(10, Math.max(1, parseFloat(rating.toFixed(1)))),
      goals,
      assists,
      shots: 0,
      shotsOnTarget: 0,
      passes: 0,
      passesCompleted: 0,
      tackles: 0,
      interceptions: 0,
      saves,
      foulsCommitted: 0,
      yellowCards,
      redCards,
    };
  });

  return performances;
}
