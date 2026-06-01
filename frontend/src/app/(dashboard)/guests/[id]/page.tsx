'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { guestsApi } from '@/lib/api';
import { formatDate, formatCurrency, reservationStatusDot, reservationStatusLabel } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';

export default function GuestProfilePage() {
  const { id } = useParams<{ id: string }>();

  const { data: guest, isLoading } = useQuery({
    queryKey: ['guest', id],
    queryFn: () => guestsApi.get(id),
  });

  if (isLoading || !guest) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-5 h-5 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/guests" className="text-gray-400 hover:text-gray-700 transition-colors">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-sm font-semibold text-gray-900">{guest.firstName} {guest.lastName}</h1>
          {guest.email && <p className="text-xs text-gray-400 mt-0.5">{guest.email}</p>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Profile info */}
        <div className="col-span-1 bg-white border border-gray-100 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Profile</h2>
          <dl className="space-y-2.5">
            {[
              ['Phone', guest.phone ?? '—'],
              ['Email', guest.email ?? '—'],
              ['Nationality', guest.nationality ?? '—'],
              ['ID / Passport', guest.idNumber ?? '—'],
              ['Member since', formatDate(guest.createdAt)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] text-gray-400">{label}</dt>
                <dd className="text-xs text-gray-700 mt-0.5 font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Stats */}
          {guest.stats && (
            <div className="pt-3 border-t border-gray-50 space-y-2">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Stats</h3>
              <div className="flex justify-between">
                <span className="text-xs text-gray-400">Total stays</span>
                <span className="text-xs font-semibold text-gray-900">{guest.stats.totalStays}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-gray-400">Total spent</span>
                <span className="text-xs font-semibold text-gray-900 font-mono">{formatCurrency(guest.stats.totalSpent)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Reservation history */}
        <div className="col-span-2 bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Stay History</h2>
          </div>
          {guest.reservations && guest.reservations.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Room', 'Check-in', 'Check-out', 'Status', 'Amount'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {guest.reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/reservations/${r.id}`} className="font-mono text-xs text-gray-700 hover:text-blue-600 transition-colors">
                        {r.room?.number ?? '—'}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(r.checkIn)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(r.checkOut)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${reservationStatusDot[r.status]}`} />
                        <span className="text-xs text-gray-600">{reservationStatusLabel[r.status]}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700">{formatCurrency(r.totalAmount)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-center py-12 text-sm text-gray-400">No stays yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
