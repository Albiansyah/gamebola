'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCareerStore } from '@/stores';
import type { Player, Position } from '@/types/game';

type SortKey = 'name' | 'position' | 'rating' | 'age' | 'value' | 'wage';
type PositionFilter = 'all' | 'GK' | 'DEF' | 'MID' | 'ATT';

const POSITION_GROUPS: Record<PositionFilter, Position[]> = {
  all: [],
  GK: ['GK'] as Position[],
  DEF: ['CB', 'LB', 'RB'] as Position[],
  MID: ['CDM', 'CM', 'CAM', 'LM', 'RM'] as Position[],
  ATT: ['LW', 'RW', 'ST', 'CF'] as Position[],
};

function getPlayerAge(player: Player): number {
  const today = new Date();
  const birth = new Date(player.dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function formatValue(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

export default function SquadPage() {
  const squad = useCareerStore((s) => s.squad);
  const managedClub = useCareerStore((s) => s.managedClub);
  const [sortKey, setSortKey] = useState<SortKey>('rating');
  const [sortAsc, setSortAsc] = useState(false);
  const [posFilter, setPosFilter] = useState<PositionFilter>('all');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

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

  // Filter
  let filteredSquad = squad;
  if (posFilter !== 'all') {
    filteredSquad = squad.filter((p) => POSITION_GROUPS[posFilter].includes(p.position));
  }

  // Sort
  const sortedSquad = [...filteredSquad].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'name':
        cmp = `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
        break;
      case 'position':
        cmp = a.position.localeCompare(b.position);
        break;
      case 'rating':
        cmp = a.overallRating - b.overallRating;
        break;
      case 'age':
        cmp = getPlayerAge(a) - getPlayerAge(b);
        break;
      case 'value':
        cmp = a.marketValue - b.marketValue;
        break;
      case 'wage':
        cmp = a.wage - b.wage;
        break;
    }
    return sortAsc ? cmp : -cmp;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const renderSortHeader = (label: string, field: SortKey) => (
    <button
      onClick={() => handleSort(field)}
      className={`text-xs font-medium uppercase tracking-wide ${
        sortKey === field ? 'text-pitch-400' : 'text-stadium-400'
      } hover:text-stadium-200 transition-colors`}
    >
      {label} {sortKey === field && (sortAsc ? '\u2191' : '\u2193')}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-kit-white">Squad Management</h1>
          <p className="text-sm text-stadium-400 mt-1">{squad.length} players &middot; Avg rating: {squad.length > 0 ? Math.round(squad.reduce((sum, p) => sum + p.overallRating, 0) / squad.length) : 0}</p>
        </div>
      </div>

      {/* Position Filter */}
      <div className="flex gap-2 flex-wrap">
        {(['all', 'GK', 'DEF', 'MID', 'ATT'] as PositionFilter[]).map((filter) => (
          <button
            key={filter}
            onClick={() => setPosFilter(filter)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              posFilter === filter
                ? 'bg-pitch-600 text-kit-white'
                : 'bg-stadium-800 text-stadium-300 hover:text-kit-white'
            }`}
          >
            {filter === 'all' ? 'All' : filter}
          </button>
        ))}
      </div>

      {/* Player Table */}
      <div className="overflow-x-auto rounded-xl border border-stadium-800">
        <table className="w-full text-sm">
          <thead className="bg-stadium-900">
            <tr>
              <th className="text-left px-4 py-3">{renderSortHeader('Player', 'name')}</th>
              <th className="text-left px-3 py-3">{renderSortHeader('Pos', 'position')}</th>
              <th className="text-center px-3 py-3">{renderSortHeader('Age', 'age')}</th>
              <th className="text-center px-3 py-3">{renderSortHeader('OVR', 'rating')}</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">PAC</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">SHO</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">PAS</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">DRI</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">DEF</th>
              <th className="text-center px-3 py-3 hidden sm:table-cell">PHY</th>
              <th className="text-right px-4 py-3 hidden md:table-cell">{renderSortHeader('Value', 'value')}</th>
              <th className="text-right px-4 py-3 hidden md:table-cell">{renderSortHeader('Wage', 'wage')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stadium-800">
            {sortedSquad.map((player) => (
              <tr
                key={player.id}
                onClick={() => setSelectedPlayer(selectedPlayer?.id === player.id ? null : player)}
                className={`cursor-pointer transition-colors ${
                  selectedPlayer?.id === player.id
                    ? 'bg-pitch-950/30'
                    : 'hover:bg-stadium-800/50'
                }`}
              >
                <td className="px-4 py-3">
                  <span className="text-kit-white font-medium">{player.firstName} {player.lastName}</span>
                </td>
                <td className="px-3 py-3">
                  <span className="text-xs px-2 py-0.5 rounded bg-stadium-700 text-stadium-200 font-mono">
                    {player.position}
                  </span>
                </td>
                <td className="px-3 py-3 text-center text-stadium-300">{getPlayerAge(player)}</td>
                <td className="px-3 py-3 text-center">
                  <span className={`font-semibold ${
                    player.overallRating >= 80 ? 'text-pitch-400' :
                    player.overallRating >= 70 ? 'text-gold' :
                    player.overallRating >= 60 ? 'text-stadium-200' :
                    'text-stadium-400'
                  }`}>
                    {player.overallRating}
                  </span>
                </td>
                <td className="px-3 py-3 text-center text-stadium-300 hidden sm:table-cell">{player.pace}</td>
                <td className="px-3 py-3 text-center text-stadium-300 hidden sm:table-cell">{player.shooting}</td>
                <td className="px-3 py-3 text-center text-stadium-300 hidden sm:table-cell">{player.passing}</td>
                <td className="px-3 py-3 text-center text-stadium-300 hidden sm:table-cell">{player.dribbling}</td>
                <td className="px-3 py-3 text-center text-stadium-300 hidden sm:table-cell">{player.defending}</td>
                <td className="px-3 py-3 text-center text-stadium-300 hidden sm:table-cell">{player.physical}</td>
                <td className="px-4 py-3 text-right text-stadium-300 hidden md:table-cell">{formatValue(player.marketValue)}</td>
                <td className="px-4 py-3 text-right text-stadium-300 hidden md:table-cell">{formatValue(player.wage)}/w</td>
              </tr>
            ))}
          </tbody>
        </table>
        {sortedSquad.length === 0 && (
          <div className="p-8 text-center text-stadium-400">
            No players found for this filter.
          </div>
        )}
      </div>

      {/* Player Detail Panel */}
      {selectedPlayer && (
        <div className="p-6 bg-stadium-900 rounded-xl border border-stadium-800">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-kit-white">{selectedPlayer.firstName} {selectedPlayer.lastName}</h2>
              <p className="text-sm text-stadium-400">{selectedPlayer.position} &middot; Age {getPlayerAge(selectedPlayer)} &middot; {selectedPlayer.nationality}</p>
            </div>
            <button
              onClick={() => setSelectedPlayer(null)}
              className="text-stadium-400 hover:text-kit-white text-lg"
            >
              &times;
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
            <AttributeBar label="Pace" value={selectedPlayer.pace} />
            <AttributeBar label="Shooting" value={selectedPlayer.shooting} />
            <AttributeBar label="Passing" value={selectedPlayer.passing} />
            <AttributeBar label="Dribbling" value={selectedPlayer.dribbling} />
            <AttributeBar label="Defending" value={selectedPlayer.defending} />
            <AttributeBar label="Physical" value={selectedPlayer.physical} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-sm">
            <div>
              <span className="text-stadium-400">Fitness</span>
              <p className="text-kit-white">{selectedPlayer.fitness}%</p>
            </div>
            <div>
              <span className="text-stadium-400">Morale</span>
              <p className="text-kit-white">{selectedPlayer.morale}%</p>
            </div>
            <div>
              <span className="text-stadium-400">Market Value</span>
              <p className="text-kit-white">{formatValue(selectedPlayer.marketValue)}</p>
            </div>
            <div>
              <span className="text-stadium-400">Wage</span>
              <p className="text-kit-white">{formatValue(selectedPlayer.wage)}/week</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AttributeBar({ label, value }: { label: string; value: number }) {
  const color = value >= 80 ? 'bg-pitch-500' : value >= 65 ? 'bg-gold' : value >= 50 ? 'bg-stadium-500' : 'bg-red-500';
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-stadium-400">{label}</span>
        <span className="text-kit-white font-medium">{value}</span>
      </div>
      <div className="h-1.5 bg-stadium-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
