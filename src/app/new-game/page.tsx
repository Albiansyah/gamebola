'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCareerStore } from '@/stores';
import { useSeasonStore } from '@/stores';
import type { Club, Player, Position } from '@/types/game';

// ─── Inline League Data ─────────────────────────────────────────────────────────

const LEAGUE_CLUBS: Array<{
  id: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  reputation: number;
  budget: number;
  wageBudget: number;
  primaryColor: string;
  secondaryColor: string;
}> = [
  { id: 'club_01', name: 'Metro FC', shortName: 'MFC', city: 'Metropolis', country: 'England', reputation: 85, budget: 80_000_000, wageBudget: 2_500_000, primaryColor: '#1e40af', secondaryColor: '#ffffff' },
  { id: 'club_02', name: 'Riverside United', shortName: 'RIV', city: 'Riverside', country: 'England', reputation: 78, budget: 55_000_000, wageBudget: 1_800_000, primaryColor: '#dc2626', secondaryColor: '#ffffff' },
  { id: 'club_03', name: 'Greenwood City', shortName: 'GWC', city: 'Greenwood', country: 'England', reputation: 72, budget: 40_000_000, wageBudget: 1_500_000, primaryColor: '#16a34a', secondaryColor: '#ffffff' },
  { id: 'club_04', name: 'Port Athletic', shortName: 'PAT', city: 'Porttown', country: 'England', reputation: 70, budget: 35_000_000, wageBudget: 1_300_000, primaryColor: '#7c3aed', secondaryColor: '#fbbf24' },
  { id: 'club_05', name: 'Northgate Rangers', shortName: 'NGR', city: 'Northgate', country: 'England', reputation: 68, budget: 30_000_000, wageBudget: 1_200_000, primaryColor: '#ea580c', secondaryColor: '#000000' },
  { id: 'club_06', name: 'Hillcrest Town', shortName: 'HCT', city: 'Hillcrest', country: 'England', reputation: 65, budget: 25_000_000, wageBudget: 1_000_000, primaryColor: '#0891b2', secondaryColor: '#ffffff' },
  { id: 'club_07', name: 'Eastbourne FC', shortName: 'EFC', city: 'Eastbourne', country: 'England', reputation: 62, budget: 20_000_000, wageBudget: 900_000, primaryColor: '#4f46e5', secondaryColor: '#ffffff' },
  { id: 'club_08', name: 'Lakeside Wanderers', shortName: 'LKW', city: 'Lakeside', country: 'England', reputation: 60, budget: 18_000_000, wageBudget: 800_000, primaryColor: '#ca8a04', secondaryColor: '#1e293b' },
];

const POSITIONS: Position[] = ['GK', 'CB', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CM', 'CAM', 'LW', 'RW', 'ST', 'CF', 'GK', 'CB', 'LB', 'CM', 'RW', 'ST'] as Position[];

const FIRST_NAMES = ['James', 'Oliver', 'Lucas', 'Marcus', 'Daniel', 'Thomas', 'Ryan', 'Nathan', 'Aaron', 'Kyle', 'Ben', 'Sam', 'Jack', 'Harry', 'Charlie', 'George', 'Leo', 'Max', 'Ethan', 'Noah'];
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Anderson', 'Taylor', 'Thomas', 'Moore', 'Jackson', 'White', 'Harris', 'Clark', 'Lewis', 'Walker'];

function generateSquad(clubId: string, reputation: number): Player[] {
  const baseRating = Math.floor(reputation * 0.75);
  const players: Player[] = [];

  for (let i = 0; i < POSITIONS.length; i++) {
    const rating = Math.max(50, Math.min(90, baseRating + Math.floor(Math.random() * 16) - 8));
    const age = 18 + Math.floor(Math.random() * 16);
    const firstName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const lastName = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];

    players.push({
      id: `player_${clubId}_${i}`,
      saveGameId: 'save_001',
      clubId,
      firstName,
      lastName,
      dateOfBirth: new Date(2024 - age, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      nationality: 'England',
      position: POSITIONS[i],
      secondPosition: null,
      preferredFoot: Math.random() > 0.3 ? 'RIGHT' : 'LEFT',
      contractStatus: 'ACTIVE',
      contractExpiry: new Date(2026, 5, 30),
      wage: Math.floor(rating * 1000 + Math.random() * 20000),
      marketValue: Math.floor(rating * 100000 + Math.random() * 5000000),
      pace: Math.max(40, rating + Math.floor(Math.random() * 10) - 5),
      shooting: Math.max(40, rating + Math.floor(Math.random() * 10) - 5),
      passing: Math.max(40, rating + Math.floor(Math.random() * 10) - 5),
      dribbling: Math.max(40, rating + Math.floor(Math.random() * 10) - 5),
      defending: Math.max(40, rating + Math.floor(Math.random() * 10) - 5),
      physical: Math.max(40, rating + Math.floor(Math.random() * 10) - 5),
      goalkeeping: POSITIONS[i] === 'GK' ? rating + 10 : 20,
      stamina: 70 + Math.floor(Math.random() * 20),
      morale: 60 + Math.floor(Math.random() * 30),
      fitness: 80 + Math.floor(Math.random() * 20),
      potential: Math.min(99, rating + Math.floor(Math.random() * 15)),
      overallRating: rating,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Player);
  }
  return players;
}

export default function NewGamePage() {
  const router = useRouter();
  const initializeCareer = useCareerStore((s) => s.initializeCareer);
  const initializeSeason = useSeasonStore((s) => s.initializeSeason);
  const [managerName, setManagerName] = useState('');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const handleStartGame = () => {
    if (!selectedClubId || !managerName.trim()) return;
    setIsStarting(true);

    // Generate clubs
    const clubs: Club[] = LEAGUE_CLUBS.map((c) => ({
      ...c,
      saveGameId: 'save_001',
      stadiumName: `${c.city} Stadium`,
      stadiumCapacity: 20000 + Math.floor(c.reputation * 300),
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    // Generate players for all clubs
    const allPlayers: Player[] = [];
    for (const club of LEAGUE_CLUBS) {
      const squad = generateSquad(club.id, club.reputation);
      allPlayers.push(...squad);
    }

    const startDate = new Date(2024, 7, 1); // August 1, 2024

    // Initialize career store
    initializeCareer(
      'save_001',
      managerName.trim(),
      selectedClubId,
      clubs,
      allPlayers,
      startDate,
      1
    );

    // Initialize season store
    const clubIds = LEAGUE_CLUBS.map((c) => c.id);
    initializeSeason('season_001', 2024, clubIds, startDate, 7, 42);

    router.push('/game');
  };

  return (
    <div className="min-h-screen bg-stadium-950 flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 border-b border-stadium-800">
        <h1 className="text-2xl font-bold text-kit-white">New Game Setup</h1>
        <p className="text-sm text-stadium-400 mt-1">Choose your club and enter your name to begin</p>
      </header>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 space-y-8">
        {/* Manager Name */}
        <div className="space-y-2">
          <label htmlFor="manager-name" className="block text-sm font-medium text-stadium-200">
            Manager Name
          </label>
          <input
            id="manager-name"
            type="text"
            value={managerName}
            onChange={(e) => setManagerName(e.target.value)}
            placeholder="Enter your name..."
            className="w-full max-w-sm px-4 py-2 bg-stadium-800 border border-stadium-700 rounded-lg text-kit-white placeholder-stadium-500 focus:outline-none focus:ring-2 focus:ring-pitch-500 focus:border-transparent"
          />
        </div>

        {/* Club Selection */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-stadium-200">
            Select Your Club
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LEAGUE_CLUBS.map((club) => (
              <button
                key={club.id}
                onClick={() => setSelectedClubId(club.id)}
                className={`flex flex-col items-start gap-2 p-4 rounded-lg border transition-all text-left ${
                  selectedClubId === club.id
                    ? 'border-pitch-500 bg-pitch-950/50 ring-2 ring-pitch-500/30'
                    : 'border-stadium-700 bg-stadium-900 hover:border-stadium-500'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-full border border-stadium-600"
                    style={{ backgroundColor: club.primaryColor }}
                  />
                  <span className="font-semibold text-kit-white text-sm">{club.name}</span>
                </div>
                <div className="flex flex-col gap-1 text-xs text-stadium-400">
                  <span>{club.city}</span>
                  <span>Rep: {club.reputation} / Budget: {(club.budget / 1_000_000).toFixed(0)}M</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Start Game */}
        <div className="pt-4">
          <button
            onClick={handleStartGame}
            disabled={!selectedClubId || !managerName.trim() || isStarting}
            className="inline-flex items-center justify-center px-8 py-3 text-lg font-semibold text-kit-white bg-pitch-600 rounded-lg hover:bg-pitch-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isStarting ? 'Starting...' : 'Start Career'}
          </button>
        </div>
      </div>
    </div>
  );
}
