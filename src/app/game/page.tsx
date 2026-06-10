'use client';

import Link from 'next/link';
import { useCareerStore, useSeasonStore } from '@/stores';

export default function GameDashboard() {
  const managedClub = useCareerStore((s) => s.managedClub);
  const squad = useCareerStore((s) => s.squad);
  const managerName = useCareerStore((s) => s.managerName);
  const currentDate = useCareerStore((s) => s.currentDate);
  const currentSeason = useCareerStore((s) => s.currentSeason);
  const tactics = useCareerStore((s) => s.tactics);
  const standings = useSeasonStore((s) => s.standings);
  const currentMatchWeek = useSeasonStore((s) => s.currentMatchWeek);
  const totalMatchWeeks = useSeasonStore((s) => s.totalMatchWeeks);
  const isWindowOpen = useCareerStore((s) => s.isWindowOpen);

  // If no career initialized, show placeholder
  if (!managedClub) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-stadium-400 text-lg">No active career found.</p>
        <Link
          href="/new-game"
          className="px-6 py-2 bg-pitch-600 text-kit-white rounded-lg hover:bg-pitch-500 transition-colors"
        >
          Start New Game
        </Link>
      </div>
    );
  }

  // Find our club in standings
  const ourStanding = standings.find((s) => s.clubId === managedClub.id);
  const topPlayers = [...squad].sort((a, b) => b.overallRating - a.overallRating).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Club Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-6 bg-stadium-900 rounded-xl border border-stadium-800">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-kit-white shrink-0"
          style={{ backgroundColor: managedClub.primaryColor ?? '#16a34a' }}
        >
          {managedClub.shortName.charAt(0)}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-kit-white">{managedClub.name}</h1>
          <p className="text-sm text-stadium-400">
            Manager: {managerName} &middot; Season {currentSeason} &middot; {managedClub.city}, {managedClub.country}
          </p>
        </div>
        <div className="flex flex-col items-end text-right text-sm">
          <span className="text-stadium-300">{currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <span className="text-stadium-400">Week {currentMatchWeek} of {totalMatchWeeks}</span>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="League Position" value={ourStanding ? `#${ourStanding.position}` : '-'} />
        <StatCard label="Points" value={ourStanding ? String(ourStanding.points) : '0'} />
        <StatCard label="Budget" value={`${(managedClub.budget / 1_000_000).toFixed(1)}M`} />
        <StatCard label="Squad Size" value={String(squad.length)} />
      </div>

      {/* Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Season Progress */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-kit-white">Season Progress</h2>
            <Link href="/game/table" className="text-xs text-pitch-400 hover:text-pitch-300">
              View Table &rarr;
            </Link>
          </div>
          {ourStanding ? (
            <div className="space-y-3">
              <div className="grid grid-cols-5 gap-2 text-center text-sm">
                <div>
                  <div className="text-stadium-400">P</div>
                  <div className="font-semibold text-kit-white">{ourStanding.played}</div>
                </div>
                <div>
                  <div className="text-stadium-400">W</div>
                  <div className="font-semibold text-pitch-400">{ourStanding.won}</div>
                </div>
                <div>
                  <div className="text-stadium-400">D</div>
                  <div className="font-semibold text-stadium-300">{ourStanding.drawn}</div>
                </div>
                <div>
                  <div className="text-stadium-400">L</div>
                  <div className="font-semibold text-red-400">{ourStanding.lost}</div>
                </div>
                <div>
                  <div className="text-stadium-400">GD</div>
                  <div className={`font-semibold ${ourStanding.goalDifference >= 0 ? 'text-pitch-400' : 'text-red-400'}`}>
                    {ourStanding.goalDifference > 0 ? '+' : ''}{ourStanding.goalDifference}
                  </div>
                </div>
              </div>
              {ourStanding.form && (
                <div className="flex items-center gap-1 mt-2">
                  <span className="text-xs text-stadium-400 mr-2">Form:</span>
                  {ourStanding.form.split('').slice(-5).map((f, i) => (
                    <span
                      key={i}
                      className={`w-5 h-5 rounded text-xs flex items-center justify-center font-medium ${
                        f === 'W' ? 'bg-pitch-600 text-kit-white' :
                        f === 'D' ? 'bg-stadium-600 text-kit-white' :
                        'bg-red-600 text-kit-white'
                      }`}
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-stadium-400">Season has not started yet.</p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Quick Actions</h2>
          <div className="space-y-2">
            <Link
              href="/game/match"
              className="flex items-center gap-3 p-3 rounded-lg bg-stadium-800 hover:bg-stadium-700 transition-colors"
            >
              <span className="text-lg">&#9917;</span>
              <div>
                <span className="text-sm font-medium text-kit-white">Play Next Match</span>
                <p className="text-xs text-stadium-400">Week {currentMatchWeek}</p>
              </div>
            </Link>
            <Link
              href="/game/squad"
              className="flex items-center gap-3 p-3 rounded-lg bg-stadium-800 hover:bg-stadium-700 transition-colors"
            >
              <span className="text-lg">&#128101;</span>
              <div>
                <span className="text-sm font-medium text-kit-white">Manage Squad</span>
                <p className="text-xs text-stadium-400">{squad.length} players</p>
              </div>
            </Link>
            <Link
              href="/game/transfers"
              className="flex items-center gap-3 p-3 rounded-lg bg-stadium-800 hover:bg-stadium-700 transition-colors"
            >
              <span className="text-lg">&#128176;</span>
              <div>
                <span className="text-sm font-medium text-kit-white">Transfer Market</span>
                <p className="text-xs text-stadium-400">
                  {isWindowOpen ? 'Window Open' : 'Window Closed'}
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Top Players */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-kit-white">Top Players</h2>
            <Link href="/game/squad" className="text-xs text-pitch-400 hover:text-pitch-300">
              View All &rarr;
            </Link>
          </div>
          <div className="space-y-2">
            {topPlayers.map((player) => (
              <div key={player.id} className="flex items-center justify-between p-2 rounded-lg bg-stadium-800/50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-stadium-400 w-8">{player.position}</span>
                  <span className="text-sm text-kit-white">{player.firstName} {player.lastName}</span>
                </div>
                <span className={`text-sm font-semibold ${
                  player.overallRating >= 80 ? 'text-pitch-400' :
                  player.overallRating >= 70 ? 'text-gold' :
                  'text-stadium-300'
                }`}>
                  {player.overallRating}
                </span>
              </div>
            ))}
            {topPlayers.length === 0 && (
              <p className="text-sm text-stadium-400">No players in squad.</p>
            )}
          </div>
        </div>

        {/* Tactics Summary */}
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Current Tactics</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-stadium-400">Style</span>
              <p className="text-kit-white capitalize">{tactics.style.replace('_', ' ')}</p>
            </div>
            <div>
              <span className="text-stadium-400">Pressing</span>
              <p className="text-kit-white capitalize">{tactics.pressing}</p>
            </div>
            <div>
              <span className="text-stadium-400">Passing</span>
              <p className="text-kit-white capitalize">{tactics.passing}</p>
            </div>
            <div>
              <span className="text-stadium-400">Defensive Line</span>
              <p className="text-kit-white capitalize">{tactics.defensiveLine}</p>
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
