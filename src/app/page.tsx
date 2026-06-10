import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stadium-950">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-pitch-950)_0%,_var(--color-stadium-950)_70%)] opacity-50" />

      <main className="relative z-10 flex flex-col items-center justify-center gap-8 px-4 text-center">
        {/* Logo / Title */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center justify-center w-20 h-20 rounded-full bg-pitch-600 shadow-lg shadow-pitch-600/30">
            <span className="text-3xl font-bold text-kit-white">G</span>
          </div>
          <h1 className="mt-4 text-5xl font-bold tracking-tight text-kit-white sm:text-6xl">
            Gamebola
          </h1>
          <p className="mt-2 text-lg text-stadium-300 max-w-md">
            Football Career Simulator
          </p>
        </div>

        {/* Description */}
        <p className="max-w-lg text-stadium-400 leading-relaxed">
          Build your football dynasty from the ground up. Pick a club, manage your squad,
          negotiate transfers, set tactics, and lead your team through season after season
          of competitive football.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 mt-4">
          <Link
            href="/new-game"
            className="inline-flex items-center justify-center px-8 py-3 text-lg font-semibold text-kit-white bg-pitch-600 rounded-lg hover:bg-pitch-500 transition-colors shadow-lg shadow-pitch-600/20"
          >
            New Game
          </Link>
          <button
            disabled
            className="inline-flex items-center justify-center px-8 py-3 text-lg font-semibold text-stadium-400 bg-stadium-800 rounded-lg border border-stadium-700 cursor-not-allowed opacity-60"
          >
            Load Game
          </button>
        </div>

        {/* Feature list */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-12 max-w-2xl w-full">
          <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-stadium-900/50 border border-stadium-800">
            <span className="text-2xl">&#9917;</span>
            <span className="text-sm font-medium text-stadium-200">Match Simulation</span>
            <span className="text-xs text-stadium-400 text-center">Realistic match engine with events and stats</span>
          </div>
          <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-stadium-900/50 border border-stadium-800">
            <span className="text-2xl">&#128176;</span>
            <span className="text-sm font-medium text-stadium-200">Transfer Market</span>
            <span className="text-xs text-stadium-400 text-center">Buy and sell players to build your squad</span>
          </div>
          <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-stadium-900/50 border border-stadium-800">
            <span className="text-2xl">&#127942;</span>
            <span className="text-sm font-medium text-stadium-200">League Seasons</span>
            <span className="text-xs text-stadium-400 text-center">Compete across full seasons with standings</span>
          </div>
        </div>
      </main>
    </div>
  );
}
