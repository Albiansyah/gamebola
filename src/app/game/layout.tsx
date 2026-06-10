'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCareerStore } from '@/stores';

const NAV_ITEMS = [
  { href: '/game', label: 'Dashboard', icon: '&#127968;' },
  { href: '/game/squad', label: 'Squad', icon: '&#128101;' },
  { href: '/game/match', label: 'Match', icon: '&#9917;' },
  { href: '/game/transfers', label: 'Transfers', icon: '&#128176;' },
  { href: '/game/table', label: 'Table', icon: '&#127942;' },
  { href: '/game/career', label: 'Career', icon: '&#128202;' },
];

export default function GameLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const managedClub = useCareerStore((s) => s.managedClub);
  const managerName = useCareerStore((s) => s.managerName);
  const currentDate = useCareerStore((s) => s.currentDate);

  return (
    <div className="min-h-screen flex flex-col bg-stadium-950">
      {/* Top bar */}
      <header className="sticky top-0 z-50 bg-stadium-900 border-b border-stadium-800 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-pitch-600 flex items-center justify-center">
                <span className="text-sm font-bold text-kit-white">G</span>
              </div>
              <span className="text-lg font-bold text-kit-white hidden sm:inline">Gamebola</span>
            </Link>
            {managedClub && (
              <div className="flex items-center gap-2 ml-4 pl-4 border-l border-stadium-700">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: managedClub.primaryColor ?? '#16a34a' }}
                />
                <span className="text-sm font-medium text-stadium-200">{managedClub.name}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-stadium-400">
            {managerName && <span className="hidden sm:inline">{managerName}</span>}
            {currentDate && (
              <span className="text-stadium-300">
                {currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Navigation + Content */}
      <div className="flex flex-1">
        {/* Sidebar navigation (desktop) */}
        <nav className="hidden md:flex flex-col w-52 bg-stadium-900 border-r border-stadium-800 py-4 px-2 shrink-0">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-1 ${
                  isActive
                    ? 'bg-pitch-600/20 text-pitch-400 border border-pitch-600/30'
                    : 'text-stadium-300 hover:text-kit-white hover:bg-stadium-800'
                }`}
              >
                <span dangerouslySetInnerHTML={{ __html: item.icon }} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile bottom navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-stadium-900 border-t border-stadium-800 px-2 py-2">
          <div className="flex justify-around">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-1 px-2 py-1 rounded text-xs ${
                    isActive ? 'text-pitch-400' : 'text-stadium-400'
                  }`}
                >
                  <span dangerouslySetInnerHTML={{ __html: item.icon }} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1 overflow-auto pb-20 md:pb-0">
          <div className="max-w-6xl mx-auto p-4 sm:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
