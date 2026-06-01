'use client';

import { usePathname } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { Search, Command } from 'lucide-react';

const titles: Record<string, string> = {
  '/': 'Dashboard',
  '/front-desk': 'Front Desk',
  '/reservations': 'Reservations',
  '/timeline': 'Room Timeline',
  '/rooms': 'Rooms',
  '/guests': 'Guests',
  '/housekeeping': 'Housekeeping',
  '/staff': 'Staff',
  '/analytics': 'Analytics',
};

function getTitle(pathname: string) {
  if (titles[pathname]) return titles[pathname];
  for (const [prefix, title] of Object.entries(titles)) {
    if (prefix !== '/' && pathname.startsWith(prefix)) return title;
  }
  return 'Stayo HMS';
}

export function Topbar() {
  const pathname = usePathname();

  function openPalette() {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
  }

  return (
    <header className="h-12 flex items-center justify-between px-6 bg-white border-b border-gray-100 flex-shrink-0">
      <h1 className="text-sm font-semibold text-gray-900">{getTitle(pathname)}</h1>
      <div className="flex items-center gap-3">
        {/* ⌘K search trigger */}
        <button
          onClick={openPalette}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <Search size={11} />
          <span>Search</span>
          <span className="flex items-center gap-0.5 ml-1 text-gray-300">
            <Command size={9} />K
          </span>
        </button>
        <p className="text-xs text-gray-400">{formatDate(new Date().toISOString())}</p>
      </div>
    </header>
  );
}
