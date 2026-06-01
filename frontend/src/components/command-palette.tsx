'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Search, BedDouble, Users, CalendarDays, ArrowRight, Command } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────
type ResultItem = {
  id: string;
  label: string;
  sub: string;
  href: string;
  group: 'Rooms' | 'Guests' | 'Reservations';
};

// ─── Debounce hook ────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

// ─── CommandPalette ───────────────────────────────────────────
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebounce(query, 200);

  // Global Cmd+K / Ctrl+K
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(o => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (open) { setQuery(''); setActiveIdx(0); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  // Search query
  const { data, isFetching } = useQuery({
    queryKey: ['cmd-search', debouncedQuery],
    queryFn: () => dashboardApi.search(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
    staleTime: 10_000,
  });

  // Flatten results
  const results: ResultItem[] = [
    ...(data?.rooms ?? []).map(r => ({
      id: r.id, group: 'Rooms' as const,
      label: `Room ${r.number}`,
      sub: r.roomType?.name ?? '',
      href: '/rooms',
    })),
    ...(data?.guests ?? []).map(g => ({
      id: g.id, group: 'Guests' as const,
      label: `${g.firstName} ${g.lastName}`,
      sub: g.email ?? g.phone ?? '',
      href: `/guests/${g.id}`,
    })),
    ...(data?.reservations ?? []).map(r => ({
      id: r.id, group: 'Reservations' as const,
      label: r.guest ? `${r.guest.firstName} ${r.guest.lastName}` : 'Reservation',
      sub: `Room ${r.room?.number ?? '—'} · ${r.status.replace('_', ' ')}`,
      href: `/reservations/${r.id}`,
    })),
  ];

  const navigate = useCallback((href: string) => {
    setOpen(false);
    router.push(href);
  }, [router]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, results.length - 1)); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, 0)); }
      if (e.key === 'Enter' && results[activeIdx]) navigate(results[activeIdx].href);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, activeIdx, navigate]);

  // Reset active index when results change
  useEffect(() => setActiveIdx(0), [results.length]);

  const GROUP_ICON = { Rooms: BedDouble, Guests: Users, Reservations: CalendarDays };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={() => setOpen(false)}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />

      {/* Panel */}
      <div
        className="relative w-full max-w-lg mx-4 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100">
          <Search size={16} className="text-gray-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search rooms, guests, reservations…"
            className="flex-1 text-sm text-gray-900 outline-none placeholder:text-gray-400 bg-transparent"
          />
          {isFetching && (
            <div className="w-3.5 h-3.5 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin flex-shrink-0" />
          )}
          <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] text-gray-400 border border-gray-200 rounded-md flex-shrink-0">
            esc
          </kbd>
        </div>

        {/* Results */}
        {debouncedQuery.length >= 2 && (
          <div className="max-h-80 overflow-y-auto">
            {results.length === 0 && !isFetching ? (
              <p className="text-sm text-gray-400 text-center py-8">No results for "{query}"</p>
            ) : (
              <div className="py-2">
                {/* Group headers */}
                {(['Rooms', 'Guests', 'Reservations'] as const).map(group => {
                  const groupItems = results.filter(r => r.group === group);
                  if (!groupItems.length) return null;
                  const Icon = GROUP_ICON[group];
                  return (
                    <div key={group}>
                      <div className="flex items-center gap-2 px-4 py-1.5">
                        <Icon size={11} className="text-gray-300" />
                        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{group}</span>
                      </div>
                      {groupItems.map(item => {
                        const idx = results.indexOf(item);
                        return (
                          <button
                            key={item.id}
                            onClick={() => navigate(item.href)}
                            onMouseEnter={() => setActiveIdx(idx)}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                              idx === activeIdx ? 'bg-indigo-50' : 'hover:bg-gray-50'
                            )}
                          >
                            <div className={cn(
                              'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0',
                              idx === activeIdx ? 'bg-indigo-100' : 'bg-gray-50'
                            )}>
                              <Icon size={13} className={idx === activeIdx ? 'text-indigo-600' : 'text-gray-400'} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className={cn('text-sm font-medium truncate', idx === activeIdx ? 'text-indigo-900' : 'text-gray-800')}>
                                {item.label}
                              </p>
                              {item.sub && (
                                <p className="text-xs text-gray-400 truncate">{item.sub}</p>
                              )}
                            </div>
                            {idx === activeIdx && <ArrowRight size={14} className="text-indigo-400 flex-shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Empty / hint state */}
        {debouncedQuery.length < 2 && (
          <div className="px-4 py-6 text-center">
            <p className="text-xs text-gray-400">Type at least 2 characters to search</p>
            <div className="flex items-center justify-center gap-4 mt-4">
              {[
                { Icon: BedDouble, label: 'Rooms' },
                { Icon: Users, label: 'Guests' },
                { Icon: CalendarDays, label: 'Reservations' },
              ].map(({ Icon, label }) => (
                <div key={label} className="flex items-center gap-1.5 text-xs text-gray-400">
                  <Icon size={11} />
                  {label}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-gray-50 px-4 py-2 flex items-center gap-3 text-[10px] text-gray-400">
          <span className="flex items-center gap-1"><kbd className="bg-gray-50 border border-gray-200 rounded px-1 py-0.5">↑↓</kbd> navigate</span>
          <span className="flex items-center gap-1"><kbd className="bg-gray-50 border border-gray-200 rounded px-1 py-0.5">↵</kbd> open</span>
          <span className="flex items-center gap-1"><kbd className="bg-gray-50 border border-gray-200 rounded px-1 py-0.5">esc</kbd> close</span>
          <span className="ml-auto flex items-center gap-1">
            <Command size={9} /> K
          </span>
        </div>
      </div>
    </div>
  );
}
