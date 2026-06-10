'use client';

import Link from 'next/link';
import { useCareerStore, useSeasonStore } from '@/stores';

export default function TablePage() {
  const managedClub = useCareerStore((s) => s.managedClub);
  const clubs = useCareerStore((s) => s.clubs);
  const standings = useSeasonStore((s) => s.standings);
  const currentMatchWeek = useSeasonStore((s) => s.currentMatchWeek);
  const totalMatchWeeks = useSeasonStore((s) => s.totalMatchWeeks);
  const isComplete = useSeasonStore((s) => s.isComplete);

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

  // Sort standings by position
  const sortedStandings = [...standings].sort((a, b) => a.position - b.position);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-kit-white">League Table</h1>
          <p className="text-sm text-stadium-400 mt-1">
            Week {currentMatchWeek} of {totalMatchWeeks}
            {isComplete && <span className="ml-2 text-pitch-400 font-medium">Season Complete</span>}
          </p>
        </div>
      </div>

      {/* Standings Table */}
      <div className="overflow-x-auto rounded-xl border border-stadium-800">
        <table className="w-full text-sm">
          <thead className="bg-stadium-900">
            <tr>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase w-10">#</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stadium-400 uppercase">Club</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">P</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">W</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">D</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">L</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase hidden sm:table-cell">GF</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase hidden sm:table-cell">GA</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">GD</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase font-bold">Pts</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase hidden md:table-cell">Form</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stadium-800">
            {sortedStandings.map((standing, idx) => {
              const club = clubs.find((c) => c.id === standing.clubId);
              const isOurClub = standing.clubId === managedClub.id;
              const positionColor = idx === 0 ? 'text-gold' : idx < 3 ? 'text-pitch-400' : 'text-stadium-300';

              return (
                <tr
                  key={standing.id}
                  className={`transition-colors ${
                    isOurClub
                      ? 'bg-pitch-950/30 border-l-2 border-l-pitch-500'
                      : 'hover:bg-stadium-800/50'
                  }`}
                >
                  <td className={`text-center px-3 py-3 font-semibold ${positionColor}`}>
                    {standing.position}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {club?.primaryColor && (
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: club.primaryColor }}
                        />
                      )}
                      <span className={`font-medium ${isOurClub ? 'text-pitch-300' : 'text-kit-white'}`}>
                        {club?.name ?? 'Unknown'}
                      </span>
                      {isOurClub && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-pitch-600/30 text-pitch-300 font-medium">
                          YOU
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-center px-3 py-3 text-stadium-300">{standing.played}</td>
                  <td className="text-center px-3 py-3 text-stadium-300">{standing.won}</td>
                  <td className="text-center px-3 py-3 text-stadium-300">{standing.drawn}</td>
                  <td className="text-center px-3 py-3 text-stadium-300">{standing.lost}</td>
                  <td className="text-center px-3 py-3 text-stadium-300 hidden sm:table-cell">{standing.goalsFor}</td>
                  <td className="text-center px-3 py-3 text-stadium-300 hidden sm:table-cell">{standing.goalsAgainst}</td>
                  <td className="text-center px-3 py-3">
                    <span className={`font-medium ${
                      standing.goalDifference > 0 ? 'text-pitch-400' :
                      standing.goalDifference < 0 ? 'text-red-400' :
                      'text-stadium-300'
                    }`}>
                      {standing.goalDifference > 0 ? '+' : ''}{standing.goalDifference}
                    </span>
                  </td>
                  <td className="text-center px-3 py-3 font-bold text-kit-white">{standing.points}</td>
                  <td className="text-center px-3 py-3 hidden md:table-cell">
                    <div className="flex items-center justify-center gap-0.5">
                      {standing.form ? standing.form.split('').slice(-5).map((f, i) => (
                        <span
                          key={i}
                          className={`w-4 h-4 rounded-sm text-[10px] flex items-center justify-center font-medium ${
                            f === 'W' ? 'bg-pitch-600 text-kit-white' :
                            f === 'D' ? 'bg-stadium-600 text-kit-white' :
                            'bg-red-600 text-kit-white'
                          }`}
                        >
                          {f}
                        </span>
                      )) : (
                        <span className="text-xs text-stadium-500">-</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sortedStandings.length === 0 && (
          <div className="p-8 text-center text-stadium-400">
            No standings available yet. Start playing matches to see the table.
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-stadium-400">
        <span>P = Played</span>
        <span>W = Won</span>
        <span>D = Drawn</span>
        <span>L = Lost</span>
        <span>GF = Goals For</span>
        <span>GA = Goals Against</span>
        <span>GD = Goal Difference</span>
        <span>Pts = Points</span>
      </div>
    </div>
  );
}
