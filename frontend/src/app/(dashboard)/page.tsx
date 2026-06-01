'use client';

import { useQuery } from '@tanstack/react-query';
import { dashboardApi, reservationsApi } from '@/lib/api';
import {
  formatCurrency,
  formatDate,
  reservationStatusDot,
  reservationStatusLabel,
} from '@/lib/utils';
import { BedDouble, TrendingUp, LogIn, LogOut } from 'lucide-react';
import Link from 'next/link';

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500 font-medium">{label}</p>
          <p className="text-2xl font-semibold text-gray-900 mt-1 tabular-nums">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
        <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center">
          <Icon size={16} className="text-gray-500" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.getStats,
  });

  const { data: recentRes } = useQuery({
    queryKey: ['reservations', { limit: 8 }],
    queryFn: () => reservationsApi.list({ limit: 8 }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
      </div>
    );
  }

  const overview = stats?.overview;
  const today = stats?.today;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Occupancy"
          value={overview?.occupancyRate ?? '—'}
          sub={`${overview?.occupiedRooms ?? 0} of ${overview?.totalRooms ?? 0} rooms`}
          icon={TrendingUp}
        />
        <StatCard
          label="Available"
          value={overview?.availableRooms ?? '—'}
          sub={`${overview?.dirtyRooms ?? 0} dirty · ${overview?.outOfOrder ?? 0} OOO`}
          icon={BedDouble}
        />
        <StatCard
          label="Arrivals Today"
          value={today?.arrivals ?? '—'}
          icon={LogIn}
        />
        <StatCard
          label="Departures Today"
          value={today?.departures ?? '—'}
          sub={today?.revenue ? formatCurrency(today.revenue) + ' revenue' : undefined}
          icon={LogOut}
        />
      </div>

      {/* Recent Reservations */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Recent Reservations</h2>
          <Link
            href="/reservations"
            className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
          >
            View all →
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-50">
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">Guest</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">Room</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">Check-in</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">Check-out</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">Status</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(recentRes?.reservations ?? stats?.recentReservations ?? []).map((r) => (
              <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-5 py-3">
                  <Link href={`/reservations/${r.id}`} className="font-medium text-gray-900 hover:text-blue-600 transition-colors">
                    {r.guest ? `${r.guest.firstName} ${r.guest.lastName}` : '—'}
                  </Link>
                </td>
                <td className="px-5 py-3">
                  <span className="font-mono text-xs text-gray-700">
                    {r.room?.number ?? '—'}
                  </span>
                </td>
                <td className="px-5 py-3 text-gray-500 text-xs">{formatDate(r.checkIn)}</td>
                <td className="px-5 py-3 text-gray-500 text-xs">{formatDate(r.checkOut)}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${reservationStatusDot[r.status]}`} />
                    <span className="text-xs text-gray-600">{reservationStatusLabel[r.status]}</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-right">
                  <span className="font-mono text-xs text-gray-700">{formatCurrency(r.totalAmount)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!(recentRes?.reservations?.length || stats?.recentReservations?.length) && (
          <p className="text-center py-10 text-sm text-gray-400">No reservations yet</p>
        )}
      </div>
    </div>
  );
}
