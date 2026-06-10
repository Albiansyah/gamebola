'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCareerStore, useSeasonStore, useMatchStore } from '@/stores';
import type { Formation, TeamLineup, LineupPlayer } from '@/types/engine';
import type { Player, Position } from '@/types/game';

function buildLineup(squad: Player[], clubId: string, formation: Formation): TeamLineup {
  // Simple lineup builder - pick best 11 by overall rating for formation positions
  const positionSlots: Position[] = getFormationPositions(formation);
  const available = [...squad].sort((a, b) => b.overallRating - a.overallRating);
  const startingXI: LineupPlayer[] = [];
  const used = new Set<string>();

  for (const slotPos of positionSlots) {
    // Try to find a player who plays this position
    let pick = available.find((p) => p.position === slotPos && !used.has(p.id));
    if (!pick) {
      // Fall back to any available player
      pick = available.find((p) => !used.has(p.id));
    }
    if (pick) {
      used.add(pick.id);
      startingXI.push({
        playerId: pick.id,
        firstName: pick.firstName,
        lastName: pick.lastName,
        position: pick.position,
        assignedPosition: slotPos,
        overallRating: pick.overallRating,
        fitness: pick.fitness,
        morale: pick.morale,
      });
    }
  }

  const substitutes: LineupPlayer[] = available
    .filter((p) => !used.has(p.id))
    .slice(0, 7)
    .map((p) => ({
      playerId: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      position: p.position,
      assignedPosition: p.position,
      overallRating: p.overallRating,
      fitness: p.fitness,
      morale: p.morale,
    }));

  return { clubId, formation, startingXI, substitutes };
}

function getFormationPositions(formation: Formation): Position[] {
  const formations: Record<Formation, Position[]> = {
    '4-4-2': ['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST', 'ST'] as Position[],
    '4-3-3': ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'CM', 'LW', 'ST', 'RW'] as Position[],
    '4-2-3-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CDM', 'LW', 'CAM', 'RW', 'ST'] as Position[],
    '3-5-2': ['GK', 'CB', 'CB', 'CB', 'LM', 'CM', 'CM', 'CM', 'RM', 'ST', 'ST'] as Position[],
    '3-4-3': ['GK', 'CB', 'CB', 'CB', 'LM', 'CM', 'CM', 'RM', 'LW', 'ST', 'RW'] as Position[],
    '5-3-2': ['GK', 'LB', 'CB', 'CB', 'CB', 'RB', 'CM', 'CM', 'CM', 'ST', 'ST'] as Position[],
    '5-4-1': ['GK', 'LB', 'CB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST'] as Position[],
    '4-5-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'CM', 'RM', 'ST'] as Position[],
    '4-1-4-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'LM', 'CM', 'CM', 'RM', 'ST'] as Position[],
  };
  return formations[formation] ?? formations['4-4-2'];
}

export default function MatchPage() {
  const managedClub = useCareerStore((s) => s.managedClub);
  const clubs = useCareerStore((s) => s.clubs);
  const allPlayers = useCareerStore((s) => s.allPlayers);
  const tactics = useCareerStore((s) => s.tactics);
  const currentMatchWeek = useSeasonStore((s) => s.currentMatchWeek);
  const getCurrentWeekFixtures = useSeasonStore((s) => s.getCurrentWeekFixtures);
  const processWeek = useSeasonStore((s) => s.processWeek);
  const advanceMatchWeek = useSeasonStore((s) => s.advanceMatchWeek);
  const advanceDate = useCareerStore((s) => s.advanceDate);
  const lastResult = useMatchStore((s) => s.lastResult);
  const simulateFullMatch = useMatchStore((s) => s.simulateFullMatch);
  const resetMatch = useMatchStore((s) => s.resetMatch);
  const isSimulating = useMatchStore((s) => s.isSimulating);

  const [matchSimulated, setMatchSimulated] = useState(false);

  if (!managedClub) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-stadium-400 text-lg">No active career found.</p>
        <Link href="/new-game" className="px-6 py-2 bg-pitch-600 text-kit-white rounded-lg hover:bg-pitch-500 transition-colors">
          Start New Game
        </Link>
      </div>
    );
  }

  const weekFixtures = getCurrentWeekFixtures();
  const ourFixture = weekFixtures?.fixtures.find(
    (f) => f.homeClubId === managedClub.id || f.awayClubId === managedClub.id
  );

  const opponentId = ourFixture
    ? ourFixture.homeClubId === managedClub.id
      ? ourFixture.awayClubId
      : ourFixture.homeClubId
    : null;
  const opponent = opponentId ? clubs.find((c) => c.id === opponentId) : null;
  const isHome = ourFixture?.homeClubId === managedClub.id;

  const handleSimulateMatch = () => {
    if (!ourFixture || !opponent) return;

    const homeClubId = ourFixture.homeClubId;
    const awayClubId = ourFixture.awayClubId;

    const homeSquad = allPlayers.filter((p) => p.clubId === homeClubId);
    const awaySquad = allPlayers.filter((p) => p.clubId === awayClubId);

    if (homeSquad.length < 11 || awaySquad.length < 11) return;

    const homeLineup = buildLineup(homeSquad, homeClubId, '4-4-2');
    const awayLineup = buildLineup(awaySquad, awayClubId, '4-3-3');

    const homeTactics = homeClubId === managedClub.id ? tactics : undefined;
    const awayTactics = awayClubId === managedClub.id ? tactics : undefined;

    const result = simulateFullMatch(homeLineup, awayLineup, homeTactics, awayTactics, Date.now());

    // Process all week fixtures (simulate others with dummy results)
    const allResults = [result];
    if (weekFixtures) {
      for (const fixture of weekFixtures.fixtures) {
        if (fixture.homeClubId === ourFixture.homeClubId && fixture.awayClubId === ourFixture.awayClubId) {
          continue; // Skip our match, already simulated
        }
        // Generate simple result for other matches
        const homeGoals = Math.floor(Math.random() * 4);
        const awayGoals = Math.floor(Math.random() * 4);
        allResults.push({
          matchId: `match_${fixture.homeClubId}_${fixture.awayClubId}`,
          homeClubId: fixture.homeClubId,
          awayClubId: fixture.awayClubId,
          homeGoals,
          awayGoals,
          events: [],
          homeStats: { possession: 50, shots: 0, shotsOnTarget: 0, corners: 0, fouls: 0, yellowCards: 0, redCards: 0, passes: 0, passAccuracy: 0, tackles: 0, saves: 0 },
          awayStats: { possession: 50, shots: 0, shotsOnTarget: 0, corners: 0, fouls: 0, yellowCards: 0, redCards: 0, passes: 0, passAccuracy: 0, tackles: 0, saves: 0 },
          attendance: 20000 + Math.floor(Math.random() * 30000),
        });
      }
    }

    processWeek(allResults);
    advanceMatchWeek();
    advanceDate(7);
    setMatchSimulated(true);
  };

  const handleNextWeek = () => {
    resetMatch();
    setMatchSimulated(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-kit-white">Match Day</h1>
      <p className="text-sm text-stadium-400">Match Week {currentMatchWeek}</p>

      {/* Pre-match / No fixture state */}
      {!ourFixture && !lastResult && (
        <div className="p-8 bg-stadium-900 rounded-xl border border-stadium-800 text-center">
          <p className="text-stadium-400">No fixture scheduled for this week.</p>
          <p className="text-xs text-stadium-500 mt-2">The season may be complete or fixtures have not been generated yet.</p>
        </div>
      )}

      {/* Pre-match state with fixture */}
      {ourFixture && !matchSimulated && !lastResult && (
        <div className="space-y-6">
          {/* Match Preview */}
          <div className="p-6 bg-stadium-900 rounded-xl border border-stadium-800">
            <div className="flex items-center justify-center gap-6 sm:gap-12">
              {/* Home */}
              <div className="flex flex-col items-center gap-2">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-kit-white"
                  style={{ backgroundColor: (isHome ? managedClub : opponent)?.primaryColor ?? '#333' }}
                >
                  {(isHome ? managedClub : opponent)?.shortName.charAt(0)}
                </div>
                <span className="text-sm font-medium text-kit-white text-center">
                  {isHome ? managedClub.name : opponent?.name}
                </span>
                {isHome && <span className="text-xs text-pitch-400">(You)</span>}
              </div>

              <div className="text-center">
                <span className="text-2xl font-bold text-stadium-400">vs</span>
                <p className="text-xs text-stadium-500 mt-1">Week {currentMatchWeek}</p>
              </div>

              {/* Away */}
              <div className="flex flex-col items-center gap-2">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-kit-white"
                  style={{ backgroundColor: (!isHome ? managedClub : opponent)?.primaryColor ?? '#333' }}
                >
                  {(!isHome ? managedClub : opponent)?.shortName.charAt(0)}
                </div>
                <span className="text-sm font-medium text-kit-white text-center">
                  {!isHome ? managedClub.name : opponent?.name}
                </span>
                {!isHome && <span className="text-xs text-pitch-400">(You)</span>}
              </div>
            </div>
          </div>

          {/* Simulate button */}
          <div className="flex justify-center">
            <button
              onClick={handleSimulateMatch}
              disabled={isSimulating}
              className="px-8 py-3 text-lg font-semibold text-kit-white bg-pitch-600 rounded-lg hover:bg-pitch-500 transition-colors disabled:opacity-50"
            >
              {isSimulating ? 'Simulating...' : 'Simulate Match'}
            </button>
          </div>
        </div>
      )}

      {/* Post-match result */}
      {lastResult && matchSimulated && (
        <div className="space-y-6">
          {/* Scoreboard */}
          <div className="p-6 bg-stadium-900 rounded-xl border border-stadium-800">
            <div className="text-center mb-2">
              <span className="text-xs text-pitch-400 font-medium uppercase tracking-wide">Full Time</span>
            </div>
            <div className="flex items-center justify-center gap-6 sm:gap-12">
              <div className="flex flex-col items-center gap-2">
                <span className="text-sm font-medium text-kit-white">
                  {clubs.find((c) => c.id === lastResult.homeClubId)?.name ?? 'Home'}
                </span>
              </div>
              <div className="text-center">
                <span className="text-4xl font-bold text-kit-white">
                  {lastResult.homeGoals} - {lastResult.awayGoals}
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <span className="text-sm font-medium text-kit-white">
                  {clubs.find((c) => c.id === lastResult.awayClubId)?.name ?? 'Away'}
                </span>
              </div>
            </div>
            {lastResult.attendance && (
              <p className="text-center text-xs text-stadium-500 mt-3">
                Attendance: {lastResult.attendance.toLocaleString()}
              </p>
            )}
          </div>

          {/* Match Events */}
          {lastResult.events.length > 0 && (
            <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
              <h2 className="text-lg font-semibold text-kit-white mb-4">Match Events</h2>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {lastResult.events
                  .filter((e) => ['goal', 'yellow_card', 'red_card'].includes(e.type))
                  .map((event, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 rounded-lg bg-stadium-800/50">
                      <span className="text-xs text-stadium-400 font-mono w-8">{event.minute}&apos;</span>
                      <span className="text-sm">
                        {event.type === 'goal' && '\u26BD'}
                        {event.type === 'yellow_card' && '\uD83D\uDFE8'}
                        {event.type === 'red_card' && '\uD83D\uDFE5'}
                      </span>
                      <span className="text-sm text-kit-white">{event.playerName}</span>
                      {event.commentary && (
                        <span className="text-xs text-stadium-400 hidden sm:inline">{event.commentary}</span>
                      )}
                    </div>
                  ))}
                {lastResult.events.filter((e) => ['goal', 'yellow_card', 'red_card'].includes(e.type)).length === 0 && (
                  <p className="text-sm text-stadium-400">No major events recorded.</p>
                )}
              </div>
            </div>
          )}

          {/* Match Stats */}
          <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
            <h2 className="text-lg font-semibold text-kit-white mb-4">Match Statistics</h2>
            <div className="space-y-3">
              <StatRow label="Possession" home={`${lastResult.homeStats.possession}%`} away={`${lastResult.awayStats.possession}%`} />
              <StatRow label="Shots" home={String(lastResult.homeStats.shots)} away={String(lastResult.awayStats.shots)} />
              <StatRow label="Shots on Target" home={String(lastResult.homeStats.shotsOnTarget)} away={String(lastResult.awayStats.shotsOnTarget)} />
              <StatRow label="Corners" home={String(lastResult.homeStats.corners)} away={String(lastResult.awayStats.corners)} />
              <StatRow label="Fouls" home={String(lastResult.homeStats.fouls)} away={String(lastResult.awayStats.fouls)} />
              <StatRow label="Yellow Cards" home={String(lastResult.homeStats.yellowCards)} away={String(lastResult.awayStats.yellowCards)} />
            </div>
          </div>

          {/* Continue */}
          <div className="flex justify-center">
            <button
              onClick={handleNextWeek}
              className="px-8 py-3 text-lg font-semibold text-kit-white bg-pitch-600 rounded-lg hover:bg-pitch-500 transition-colors"
            >
              Continue to Next Week
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatRow({ label, home, away }: { label: string; home: string; away: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-kit-white font-medium w-16 text-left">{home}</span>
      <span className="text-stadium-400 text-center flex-1">{label}</span>
      <span className="text-kit-white font-medium w-16 text-right">{away}</span>
    </div>
  );
}
