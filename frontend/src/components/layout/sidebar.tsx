'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';
import {
  LayoutDashboard, CalendarDays, GanttChartSquare, BedDouble,
  Users, Sparkles, LogOut, ChevronDown, ConciergeBell,
  BarChart2, UsersRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

// ─── Nav definition with role-based visibility ─────────────────
const nav: { href: string; label: string; icon: React.ElementType; roles: UserRole[] }[] = [
  { href: '/',             label: 'Dashboard',    icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { href: '/front-desk',  label: 'Front Desk',   icon: ConciergeBell,   roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { href: '/reservations',label: 'Reservations', icon: CalendarDays,    roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { href: '/timeline',    label: 'Timeline',     icon: GanttChartSquare,roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { href: '/rooms',       label: 'Rooms',        icon: BedDouble,       roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { href: '/guests',      label: 'Guests',       icon: Users,           roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { href: '/housekeeping',label: 'Housekeeping', icon: Sparkles,        roles: ['ADMIN', 'MANAGER', 'FRONT_DESK', 'HOUSEKEEPING'] },
  { href: '/staff',       label: 'Staff',        icon: UsersRound,      roles: ['ADMIN'] },
  { href: '/analytics',   label: 'Analytics',    icon: BarChart2,       roles: ['ADMIN', 'MANAGER'] },
];

// ─── Role label shown in user menu ─────────────────────────────
const ROLE_LABEL: Record<UserRole, string> = {
  ADMIN:        'Administrator',
  MANAGER:      'Manager',
  FRONT_DESK:   'Front Desk',
  HOUSEKEEPING: 'Housekeeping',
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hotel, logout } = useAuthStore();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const role = user?.role as UserRole | undefined;
  const visibleNav = role ? nav.filter(item => item.roles.includes(role)) : [];

  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <aside
      className="flex flex-col h-screen bg-gray-900 text-gray-300 flex-shrink-0"
      style={{ width: 220 }}
    >
      {/* Hotel name */}
      <div className="px-4 py-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">S</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate leading-tight">
              {hotel?.name ?? 'Stayo HMS'}
            </p>
            {hotel?.city && (
              <p className="text-[11px] text-gray-500 truncate">{hotel.city}</p>
            )}
          </div>
        </div>
      </div>

      {/* Navigation — only role-allowed items */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {visibleNav.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors',
                active
                  ? 'bg-white/10 text-white'
                  : 'text-gray-400 hover:bg-white/[0.05] hover:text-gray-200'
              )}
            >
              <Icon size={15} className="flex-shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User menu */}
      <div className="px-2 py-3 border-t border-white/[0.06]">
        <button
          onClick={() => setUserMenuOpen((o) => !o)}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-gray-400 hover:bg-white/[0.05] hover:text-gray-200 transition-colors"
        >
          <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
            <span className="text-[11px] font-medium text-gray-300">
              {user?.name?.[0]?.toUpperCase() ?? 'U'}
            </span>
          </div>
          <span className="flex-1 text-left truncate text-xs">{user?.name ?? 'User'}</span>
          <ChevronDown size={13} />
        </button>

        {userMenuOpen && (
          <div className="mt-1 mx-1 bg-gray-800 border border-white/[0.08] rounded-md overflow-hidden">
            <div className="px-3 py-2 border-b border-white/[0.06]">
              <p className="text-xs font-medium text-gray-200 truncate">{user?.name}</p>
              <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
              {role && (
                <span className="inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/5 text-gray-400">
                  {ROLE_LABEL[role]}
                </span>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-white/[0.05] transition-colors"
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
