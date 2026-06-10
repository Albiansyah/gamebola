'use client';

import Link from 'next/link';
import { useCareerStore, useSeasonStore } from '@/stores';

export default function CareerPage() {
  const managedClub = useCareerStore((s) => s.managedClub);
  const managerName = useCareerStore((s) => s.managerName);
  const currentSeason = useCareerStore((s) => s.currentSeason);
  const currentDate = useCareerStore((s) => s.currentDate);
  const squad = useCareerStore((s) => s.squad);
  const transfers = useCareerStore((s) => s.transfers);
  const tactics = useCareerStore((s) => s.tactics);
  const standings = useSeasonStore((s) => s.standings);
  const matchResults = useSeasonStore((s) => s.matchResults);
  const currentMatchWeek = useSeasonStore((s) => s.currentMatchWeek);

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

  const ourStanding = standings.find((s) => s.clubId === managedClub.id);

  // Calculate career stats from match results
  const ourResults = matchResults.filter(
    (r) => r.homeClubId === managedClub.id || r.awayClubId === managedClub.id
  );
  const wins = ourResults.filter((r) => {
    if (r.homeClubId === managedClub.id) return r.homeGoals > r.awayGoals;
    return r.awayGoals > r.homeGoals;
  }).length;
  const draws = ourResults.filter((r) => r.homeGoals === r.awayGoals).length;
  const losses = ourResults.length - wins - draws;
  const goalsScored = ourResults.reduce((sum, r) => {
    if (r.homeClubId === managedClub.id) return sum + r.homeGoals;
    return sum + r.awayGoals;
  }, 0);
  const goalsConceded = ourResults.reduce((sum, r) => {
    if (r.homeClubId === managedClub.id) return sum + r.awayGoals;
    return sum + r.homeGoals;
  }, 0);

  const winRate = ourResults.length > 0 ? ((wins / ourResults.length) * 100).toFixed(1) : '0.0';

  // Top squad performers by rating
  const topRated = [...squad].sort((a, b) => b.overallRating - a.overallRating).slice(0, 5);

  // Transfer summary
  const transfersIn = transfers.filter((t) => t.toClubId === managedClub.id);
  const transfersOut = transfers.filter((t) => t.fromClubId === managedClub.id);
  const totalSpent = transfersIn.reduce((sum, t) => sum + t.fee, 0);
  const totalReceived = transfersOut.reduce((sum, t) => sum + t.fee, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-kit-white">Career Overview</h1>
        <p className="text-sm text-stadium-400 mt-1">
          {managerName} &middot; {managedClub.name} &middot; Season {currentSeason}
        </p>
      </div>

      {/* Career Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Matches Played" value={String(ourResults.length)} />
        <StatCard label="Win Rate" value={`${winRate}%`} />
        <StatCard label="League Position" value={ourStanding ? `#${ourStanding.position}` : '-'} />
        <StatCard label="Points" value={ourStanding ? String(ourStanding.points) : '0'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Match Record */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Match Record</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Wins</span>
              <span className="text-lg font-bold text-pitch-400">{wins}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Draws</span>
              <span className="text-lg font-bold text-stadium-200">{draws}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Losses</span>
              <span className="text-lg font-bold text-red-400">{losses}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Goals Scored</span>
              <span className="text-lg font-bold text-kit-white">{goalsScored}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Goals Conceded</span>
              <span className="text-lg font-bold text-kit-white">{goalsConceded}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Goal Difference</span>
              <span className={`text-lg font-bold ${goalsScored - goalsConceded >= 0 ? 'text-pitch-400' : 'text-red-400'}`}>
                {goalsScored - goalsConceded > 0 ? '+' : ''}{goalsScored - goalsConceded}
              </span>
            </div>
          </div>
        </div>

        {/* Transfer Activity */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Transfer Activity</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Players Signed</span>
              <span className="text-lg font-bold text-pitch-400">{transfersIn.length}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Players Sold</span>
              <span className="text-lg font-bold text-stadium-200">{transfersOut.length}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Total Spent</span>
              <span className="text-lg font-bold text-red-400">{formatValue(totalSpent)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Total Received</span>
              <span className="text-lg font-bold text-pitch-400">{formatValue(totalReceived)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-stadium-800/50 rounded-lg">
              <span className="text-sm text-stadium-300">Net Spend</span>
              <span className={`text-lg font-bold ${totalSpent - totalReceived > 0 ? 'text-red-400' : 'text-pitch-400'}`}>
                {formatValue(totalSpent - totalReceived)}
              </span>
            </div>
          </div>
        </div>

        {/* Squad Overview */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Top Rated Players</h2>
          <div className="space-y-2">
            {topRated.map((player, idx) => (
              <div key={player.id} className="flex items-center justify-between p-2 rounded-lg bg-stadium-800/50">
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-bold w-5 ${
                    idx === 0 ? 'text-gold' : idx === 1 ? 'text-silver' : idx === 2 ? 'text-bronze' : 'text-stadium-400'
                  }`}>
                    {idx + 1}
                  </span>
                  <div>
                    <span className="text-sm text-kit-white">{player.firstName} {player.lastName}</span>
                    <span className="text-xs text-stadium-400 ml-2">{player.position}</span>
                  </div>
                </div>
                <span className={`text-sm font-semibold ${
                  player.overallRating >= 80 ? 'text-pitch-400' : 'text-gold'
                }`}>
                  {player.overallRating}
                </span>
              </div>
            ))}
            {topRated.length === 0 && (
              <p className="text-sm text-stadium-400">No players in squad.</p>
            )}
          </div>
        </div>

        {/* Season Timeline */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Season Info</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-stadium-400">Current Date</span>
              <span className="text-kit-white">{currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stadium-400">Match Week</span>
              <span className="text-kit-white">{currentMatchWeek}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stadium-400">Formation</span>
              <span className="text-kit-white">Default (4-4-2)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stadium-400">Tactic Style</span>
              <span className="text-kit-white capitalize">{tactics.style.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stadium-400">Squad Size</span>
              <span className="text-kit-white">{squad.length} players</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stadium-400">Avg Squad Rating</span>
              <span className="text-kit-white">
                {squad.length > 0 ? Math.round(squad.reduce((s, p) => s + p.overallRating, 0) / squad.length) : '-'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 bg-stadium-900 rounded-xl border border-stadium-800 text-center">
      <div className="text-xl font-bold text-kit-white">{value}</div>
      <div className="text-xs text-stadium-400 mt-1">{label}</div>
    </div>
  );
}

function formatValue(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}
