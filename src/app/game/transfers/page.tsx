'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCareerStore } from '@/stores';
import type { Player, Position } from '@/types/game';

type PositionFilter = 'all' | 'GK' | 'DEF' | 'MID' | 'ATT';

const POSITION_GROUPS: Record<PositionFilter, Position[]> = {
  all: [],
  GK: ['GK'] as Position[],
  DEF: ['CB', 'LB', 'RB'] as Position[],
  MID: ['CDM', 'CM', 'CAM', 'LM', 'RM'] as Position[],
  ATT: ['LW', 'RW', 'ST', 'CF'] as Position[],
};

function formatValue(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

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

export default function TransfersPage() {
  const managedClub = useCareerStore((s) => s.managedClub);
  const allPlayers = useCareerStore((s) => s.allPlayers);
  const clubs = useCareerStore((s) => s.clubs);
  const isWindowOpen = useCareerStore((s) => s.isWindowOpen);
  const transfers = useCareerStore((s) => s.transfers);
  const submitTransferOffer = useCareerStore((s) => s.submitTransferOffer);
  const completeTransfer = useCareerStore((s) => s.completeTransfer);

  const [posFilter, setPosFilter] = useState<PositionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxValue, setMaxValue] = useState<number | null>(null);
  const [offerStatus, setOfferStatus] = useState<string | null>(null);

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

  // Available players (not in our squad)
  let availablePlayers = allPlayers.filter((p) => p.clubId !== managedClub.id);

  // Apply filters
  if (posFilter !== 'all') {
    availablePlayers = availablePlayers.filter((p) => POSITION_GROUPS[posFilter].includes(p.position));
  }
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    availablePlayers = availablePlayers.filter(
      (p) => p.firstName.toLowerCase().includes(q) || p.lastName.toLowerCase().includes(q)
    );
  }
  if (maxValue !== null) {
    availablePlayers = availablePlayers.filter((p) => p.marketValue <= maxValue);
  }

  // Sort by rating
  availablePlayers = availablePlayers.sort((a, b) => b.overallRating - a.overallRating).slice(0, 50);

  const handleMakeOffer = (player: Player) => {
    if (!isWindowOpen) {
      setOfferStatus('Transfer window is closed.');
      return;
    }

    const offer = {
      playerId: player.id,
      fromClubId: player.clubId,
      toClubId: managedClub.id,
      fee: player.marketValue,
      wage: player.wage,
      contractYears: 3,
      isLoan: false,
    };

    const evaluation = submitTransferOffer(offer);
    if (evaluation && evaluation.isAcceptable) {
      completeTransfer(offer);
      setOfferStatus(`Transfer complete! ${player.firstName} ${player.lastName} has joined your squad.`);
    } else if (evaluation) {
      setOfferStatus(`Offer rejected: ${evaluation.reasonCode?.replace(/_/g, ' ') ?? 'Unknown reason'}`);
    } else {
      setOfferStatus('Failed to submit offer.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-kit-white">Transfer Market</h1>
          <p className="text-sm text-stadium-400 mt-1">
            Budget: {formatValue(managedClub.budget)} &middot;
            Window: <span className={isWindowOpen ? 'text-pitch-400' : 'text-red-400'}>{isWindowOpen ? 'Open' : 'Closed'}</span>
          </p>
        </div>
      </div>

      {/* Status message */}
      {offerStatus && (
        <div className="p-3 rounded-lg bg-stadium-800 border border-stadium-700">
          <p className="text-sm text-stadium-200">{offerStatus}</p>
          <button onClick={() => setOfferStatus(null)} className="text-xs text-stadium-400 hover:text-kit-white mt-1">
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search players..."
          className="flex-1 max-w-xs px-4 py-2 bg-stadium-800 border border-stadium-700 rounded-lg text-kit-white placeholder-stadium-500 focus:outline-none focus:ring-2 focus:ring-pitch-500 text-sm"
        />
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
        <select
          value={maxValue ?? ''}
          onChange={(e) => setMaxValue(e.target.value ? Number(e.target.value) : null)}
          className="px-3 py-2 bg-stadium-800 border border-stadium-700 rounded-lg text-sm text-stadium-200 focus:outline-none focus:ring-2 focus:ring-pitch-500"
        >
          <option value="">Any Value</option>
          <option value="5000000">Under 5M</option>
          <option value="10000000">Under 10M</option>
          <option value="20000000">Under 20M</option>
          <option value="50000000">Under 50M</option>
        </select>
      </div>

      {/* Player List */}
      <div className="overflow-x-auto rounded-xl border border-stadium-800">
        <table className="w-full text-sm">
          <thead className="bg-stadium-900">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-stadium-400 uppercase">Player</th>
              <th className="text-left px-3 py-3 text-xs font-medium text-stadium-400 uppercase">Club</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">Pos</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">Age</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">OVR</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-stadium-400 uppercase">Value</th>
              <th className="text-center px-3 py-3 text-xs font-medium text-stadium-400 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stadium-800">
            {availablePlayers.map((player) => {
              const playerClub = clubs.find((c) => c.id === player.clubId);
              return (
                <tr key={player.id} className="hover:bg-stadium-800/50 transition-colors">
                  <td className="px-4 py-3 text-kit-white font-medium">
                    {player.firstName} {player.lastName}
                  </td>
                  <td className="px-3 py-3 text-stadium-300 text-xs">
                    {playerClub?.shortName ?? 'Free'}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span className="text-xs px-2 py-0.5 rounded bg-stadium-700 text-stadium-200 font-mono">
                      {player.position}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center text-stadium-300">{getPlayerAge(player)}</td>
                  <td className="px-3 py-3 text-center">
                    <span className={`font-semibold ${
                      player.overallRating >= 80 ? 'text-pitch-400' :
                      player.overallRating >= 70 ? 'text-gold' :
                      'text-stadium-200'
                    }`}>
                      {player.overallRating}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-stadium-300">{formatValue(player.marketValue)}</td>
                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => handleMakeOffer(player)}
                      disabled={!isWindowOpen || player.marketValue > managedClub.budget}
                      className="px-3 py-1 text-xs font-medium rounded bg-pitch-600 text-kit-white hover:bg-pitch-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Buy
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {availablePlayers.length === 0 && (
          <div className="p-8 text-center text-stadium-400">
            No players found matching your criteria.
          </div>
        )}
      </div>

      {/* Transfer History */}
      {transfers.length > 0 && (
        <div className="p-5 bg-stadium-900 rounded-xl border border-stadium-800">
          <h2 className="text-lg font-semibold text-kit-white mb-4">Transfer History</h2>
          <div className="space-y-2">
            {transfers.slice(-10).reverse().map((t) => {
              const player = allPlayers.find((p) => p.id === t.playerId);
              const fromClub = clubs.find((c) => c.id === t.fromClubId);
              const toClub = clubs.find((c) => c.id === t.toClubId);
              return (
                <div key={t.id} className="flex items-center justify-between p-2 rounded-lg bg-stadium-800/50 text-sm">
                  <span className="text-kit-white">{player?.firstName} {player?.lastName}</span>
                  <span className="text-stadium-400 text-xs">
                    {fromClub?.shortName ?? 'Free'} &rarr; {toClub?.shortName ?? '?'}
                  </span>
                  <span className="text-stadium-300">{formatValue(t.fee)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
