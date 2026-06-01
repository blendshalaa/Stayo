'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { CommandPalette } from '@/components/command-palette';

// ─── Route access policy ──────────────────────────────────────
// Defines which roles can access each route prefix.
// Routes not listed here are accessible to ALL authenticated roles.
const ROUTE_ACCESS: { prefix: string; roles: UserRole[] }[] = [
  { prefix: '/analytics',  roles: ['ADMIN', 'MANAGER'] },
  { prefix: '/staff',      roles: ['ADMIN'] },
  { prefix: '/front-desk', roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { prefix: '/reservations',roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { prefix: '/timeline',   roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { prefix: '/rooms',      roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { prefix: '/guests',     roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
  { prefix: '/',           roles: ['ADMIN', 'MANAGER', 'FRONT_DESK'] },
];

// Default landing page per role
const ROLE_HOME: Record<UserRole, string> = {
  ADMIN:        '/',
  MANAGER:      '/',
  FRONT_DESK:   '/front-desk',
  HOUSEKEEPING: '/housekeeping',
};

function canAccess(pathname: string, role: UserRole): boolean {
  // Housekeeping can always access /housekeeping
  if (pathname.startsWith('/housekeeping')) return true;
  // Find the most specific matching policy
  const policy = ROUTE_ACCESS.find(r => pathname === r.prefix || pathname.startsWith(r.prefix + '/') || (r.prefix === '/' && pathname === '/'));
  if (!policy) return true; // No restriction — allow
  return policy.roles.includes(role);
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted) return;

    // Not authenticated → login
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    const role = user?.role as UserRole;
    if (!role) return;

    // If the user can't access the current route → redirect to their home
    if (!canAccess(pathname, role)) {
      router.replace(ROLE_HOME[role]);
    }
  }, [mounted, isAuthenticated, user, pathname, router]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
      <CommandPalette />
    </div>
  );
}
