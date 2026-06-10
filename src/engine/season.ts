/**
 * Season Management Engine
 *
 * Handles fixture generation (round-robin scheduling), standings computation,
 * and match week advancement. Pure TypeScript, client-side compatible.
 */

import { Standing } from '@/types/game';
import { FixtureSchedule, FixtureEntry, MatchResult } from '@/types/engine';
import { SeededRNG } from './rng';

// ─── Fixture Generation ─────────────────────────────────────────────────────────

/**
 * Generate a full double round-robin fixture schedule for a league.
 * Each club plays every other club twice (home and away).
 * Uses a balanced scheduling algorithm to ensure fair distribution.
 *
 * @param clubIds - Array of club IDs in the league
 * @param seasonId - The season identifier
 * @param startDate - Season start date
 * @param daysBetweenWeeks - Days between match weeks (default 7)
 * @param seed - Optional seed for shuffling
 * @returns Array of FixtureSchedule (one per match week)
 */
export function generateFixtures(
  clubIds: string[],
  seasonId: string,
  startDate: Date,
  daysBetweenWeeks: number = 7,
  seed?: number
): FixtureSchedule[] {
  if (clubIds.length < 2) {
    throw new Error('Need at least 2 clubs to generate fixtures');
  }

  const rng = seed !== undefined ? new SeededRNG(seed) : new SeededRNG(Date.now());
  const clubs = rng.shuffle(clubIds);

  // If odd number of clubs, add a "bye" placeholder
  const hasGhost = clubs.length % 2 !== 0;
  if (hasGhost) {
    clubs.push('__BYE__');
  }

  const numClubs = clubs.length;
  const numRounds = (numClubs - 1) * 2; // Double round-robin

  const schedules: FixtureSchedule[] = [];

  // Generate first half (each club plays every other once)
  const firstHalf = generateRoundRobin(clubs, numClubs);

  // Generate second half (reverse home/away)
  const secondHalf = firstHalf.map((round) =>
    round.map(([home, away]) => [away, home] as [string, string])
  );

  const allRounds = [...firstHalf, ...secondHalf];

  for (let roundIdx = 0; roundIdx < numRounds; roundIdx++) {
    const matchWeek = roundIdx + 1;
    const matchDate = new Date(startDate.getTime() + roundIdx * daysBetweenWeeks * 24 * 60 * 60 * 1000);

    const fixtures: FixtureEntry[] = allRounds[roundIdx]
      .filter(([home, away]) => home !== '__BYE__' && away !== '__BYE__')
      .map(([home, away], idx) => ({
        homeClubId: home,
        awayClubId: away,
        matchDate: new Date(matchDate.getTime() + idx * 2 * 60 * 60 * 1000), // Stagger by 2 hours
      }));

    if (fixtures.length > 0) {
      schedules.push({
        seasonId,
        matchWeek,
        fixtures,
      });
    }
  }

  return schedules;
}

/**
 * Standard round-robin scheduling (circle method).
 * Returns array of rounds, each round is an array of [home, away] pairs.
 */
function generateRoundRobin(clubs: string[], numClubs: number): [string, string][][] {
  const rounds: [string, string][][] = [];
  const fixed = clubs[0];
  const rotating = clubs.slice(1);

  for (let round = 0; round < numClubs - 1; round++) {
    const matches: [string, string][] = [];

    // First match: fixed club vs rotating[0]
    if (round % 2 === 0) {
      matches.push([fixed, rotating[0]]);
    } else {
      matches.push([rotating[0], fixed]);
    }

    // Pair up remaining clubs
    for (let i = 1; i < numClubs / 2; i++) {
      const awayIdx = rotating.length - i;
      if (awayIdx < rotating.length) {
        matches.push([rotating[i], rotating[awayIdx]]);
      }
    }

    rounds.push(matches);

    // Rotate: move last element to first position
    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  return rounds;
}

// ─── Standings Management ───────────────────────────────────────────────────────

/**
 * Create initial standings for all clubs in a season.
 */
export function createInitialStandings(
  seasonId: string,
  clubIds: string[]
): Standing[] {
  return clubIds.map((clubId, index) => ({
    id: `std_${seasonId}_${clubId}`,
    seasonId,
    clubId,
    position: index + 1,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0,
    form: '',
    createdAt: new Date(),
    updatedAt: new Date(),
  }));
}

/**
 * Update standings based on a match result.
 * Returns new standings array sorted by position.
 */
export function updateStandings(
  standings: Standing[],
  result: MatchResult
): Standing[] {
  const updated = standings.map((s) => ({ ...s }));

  const homeStanding = updated.find((s) => s.clubId === result.homeClubId);
  const awayStanding = updated.find((s) => s.clubId === result.awayClubId);

  if (!homeStanding || !awayStanding) {
    return standings;
  }

  // Update home team
  homeStanding.played++;
  homeStanding.goalsFor += result.homeGoals;
  homeStanding.goalsAgainst += result.awayGoals;

  // Update away team
  awayStanding.played++;
  awayStanding.goalsFor += result.awayGoals;
  awayStanding.goalsAgainst += result.homeGoals;

  if (result.homeGoals > result.awayGoals) {
    // Home win
    homeStanding.won++;
    homeStanding.points += 3;
    awayStanding.lost++;
    homeStanding.form = updateForm(homeStanding.form, 'W');
    awayStanding.form = updateForm(awayStanding.form, 'L');
  } else if (result.homeGoals < result.awayGoals) {
    // Away win
    awayStanding.won++;
    awayStanding.points += 3;
    homeStanding.lost++;
    homeStanding.form = updateForm(homeStanding.form, 'L');
    awayStanding.form = updateForm(awayStanding.form, 'W');
  } else {
    // Draw
    homeStanding.drawn++;
    awayStanding.drawn++;
    homeStanding.points += 1;
    awayStanding.points += 1;
    homeStanding.form = updateForm(homeStanding.form, 'D');
    awayStanding.form = updateForm(awayStanding.form, 'D');
  }

  // Recalculate goal difference
  homeStanding.goalDifference = homeStanding.goalsFor - homeStanding.goalsAgainst;
  awayStanding.goalDifference = awayStanding.goalsFor - awayStanding.goalsAgainst;

  homeStanding.updatedAt = new Date();
  awayStanding.updatedAt = new Date();

  // Sort and assign positions
  return sortStandings(updated);
}

/**
 * Process multiple match results and update standings.
 */
export function processMatchWeek(
  standings: Standing[],
  results: MatchResult[]
): Standing[] {
  let current = standings;
  for (const result of results) {
    current = updateStandings(current, result);
  }
  return current;
}

/**
 * Sort standings by points, goal difference, goals for, then alphabetically.
 */
export function sortStandings(standings: Standing[]): Standing[] {
  const sorted = [...standings].sort((a, b) => {
    // Points (descending)
    if (b.points !== a.points) return b.points - a.points;
    // Goal difference (descending)
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    // Goals for (descending)
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    // Alphabetical by clubId as tiebreaker
    return a.clubId.localeCompare(b.clubId);
  });

  // Assign positions
  return sorted.map((s, idx) => ({
    ...s,
    position: idx + 1,
  }));
}

/**
 * Keep only the last 5 results in form string.
 */
function updateForm(currentForm: string, result: 'W' | 'D' | 'L'): string {
  const form = currentForm + result;
  return form.length > 5 ? form.slice(-5) : form;
}

// ─── Season Progression ─────────────────────────────────────────────────────────

/**
 * Get the current match week based on fixtures and completed matches.
 */
export function getCurrentMatchWeek(
  fixtures: FixtureSchedule[],
  completedMatchWeeks: number[]
): number {
  for (const fixture of fixtures) {
    if (!completedMatchWeeks.includes(fixture.matchWeek)) {
      return fixture.matchWeek;
    }
  }
  // All match weeks completed
  return fixtures.length + 1;
}

/**
 * Get fixtures for a specific match week.
 */
export function getFixturesForWeek(
  fixtures: FixtureSchedule[],
  matchWeek: number
): FixtureSchedule | undefined {
  return fixtures.find((f) => f.matchWeek === matchWeek);
}

/**
 * Check if the season is complete (all match weeks played).
 */
export function isSeasonComplete(
  totalMatchWeeks: number,
  completedMatchWeeks: number[]
): boolean {
  return completedMatchWeeks.length >= totalMatchWeeks;
}

/**
 * Calculate the number of match weeks for a given number of clubs.
 * Double round-robin: (n-1) * 2 match weeks.
 */
export function calculateTotalMatchWeeks(numClubs: number): number {
  return (numClubs - 1) * 2;
}

/**
 * Get season summary statistics.
 */
export function getSeasonSummary(standings: Standing[]): {
  champion: Standing | null;
  topScorer: Standing | null;
  mostWins: Standing | null;
  bestDefense: Standing | null;
} {
  if (standings.length === 0) {
    return { champion: null, topScorer: null, mostWins: null, bestDefense: null };
  }

  const sorted = sortStandings(standings);
  const champion = sorted[0];
  const topScorer = [...sorted].sort((a, b) => b.goalsFor - a.goalsFor)[0];
  const mostWins = [...sorted].sort((a, b) => b.won - a.won)[0];
  const bestDefense = [...sorted].sort((a, b) => a.goalsAgainst - b.goalsAgainst)[0];

  return { champion, topScorer, mostWins, bestDefense };
}
